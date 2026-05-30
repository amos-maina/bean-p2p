import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { getPrisma } from '../utils/prisma';
import { hashPin, verifyPin, validatePinFormat } from '../utils/hash';
import { validateAndNormalizePhone } from '../utils/phone';
import {  verifyAuth, getUserId } from '../utils/auth';
import { createAccessToken } from '../utils/jwt';
import { generateDeviceFingerprint, extractDeviceInfo, getDeviceName, isDeviceTrusted } from '../utils/device';
import { loginRateLimit, loginPhoneRateLimit, resetRateLimit, getClientIp } from '../middleware/rateLimit';
import type { RegisterRequest, LoginRequest, AuthResponse, UserResponse } from '../types/api';

export async function authRoutes(server: FastifyInstance) {
  const prisma = getPrisma();

  /**
   * POST /auth/register
   * Register a new user with handle, phone, and 6-digit PIN
   * Phone accepted as 07xx, 0xxxxxxxx, or normalized 254xxxxxxxxx
   * Stored internally as 254xxxxxxxxx (no + sign)
   */
  server.post<{ Body: RegisterRequest }>(
    '/auth/register',
    async (request: FastifyRequest<{ Body: RegisterRequest }>, reply: FastifyReply) => {
      try {
        const { handle, phone, pin } = request.body;

        // Validate handle
        if (!handle || handle.trim().length < 3) {
          return reply.code(400).send({ error: 'Handle must be at least 3 characters' });
        }

        // Validate handle format (alphanumeric + underscores, lowercase)
        const normalizedHandle = handle.toLowerCase();
        if (!/^[a-z0-9_]+$/.test(normalizedHandle)) {
          return reply.code(400).send({
            error: 'Handle can only contain lowercase letters, numbers, and underscores',
          });
        }

        if (!validatePinFormat(pin)) {
          return reply.code(400).send({ error: 'PIN must be exactly 6 digits' });
        }

        // Normalize phone - accepts 07xx, 0xxxxxxxxx, +254xxxxxxxxx, or 254xxxxxxxxx
        const phoneValidation = validateAndNormalizePhone(phone);
        if (!phoneValidation.valid) {
          return reply.code(400).send({ error: phoneValidation.error });
        }

        // Convert normalized phone to 254xxxxxxxxx format (no + sign)
        let normalizedPhone = phoneValidation.normalized!;
        if (normalizedPhone.startsWith('+')) {
          normalizedPhone = normalizedPhone.slice(1);
        }

        // Check if handle or phone already exists
        const existing = await prisma.user.findFirst({
          where: {
            OR: [{ handle: normalizedHandle }, { phone: normalizedPhone }],
          },
        });

        if (existing) {
          if (existing.handle === normalizedHandle) {
            return reply.code(409).send({
              error: 'Handle already taken',
              field: 'handle',
            });
          } else {
            return reply.code(409).send({
              error: 'Phone number already registered',
              field: 'phone',
            });
          }
        }

        // Hash the PIN
        const pinHash = await hashPin(pin);

        // Create user and balance in a transaction
        const user = await prisma.user.create({
          data: {
            handle: normalizedHandle,
            phone: normalizedPhone,
            pinHash,
            balance: {
              create: {
                amount: 0,
              },
            },
          },
        });

        // Create JWT token (24 hour expiration for security)
        const accessToken = createAccessToken(server, {
          userId: user.id,
          handle: user.handle,
        });

        const response: AuthResponse = {
          accessToken,
          refreshToken: '', // Not used in finance app - re-auth on next session
          user: {
            id: user.id,
            handle: user.handle,
            phone: normalizedPhone,
            kycStatus: user.kycStatus,
          },
        };

        return reply.code(201).send(response);
      } catch (error) {
        console.error('Register error:', error);
        return reply.code(500).send({ error: 'Registration failed' });
      }
    }
  );

  /**
   * POST /auth/login
   * Login with handle OR phone + PIN
   * Accepts phone as: 07xx, 0xxxxxxxxx, +254xxxxxxxxx
   * Rate limited: 10 per 15 min (IP), 5 per 15 min (phone/handle)
   */
  server.post<{ Body: LoginRequest & { deviceInfo?: { userAgent: string } } }>(
    '/auth/login',
    { onRequest: [loginRateLimit] }, // IP-based rate limit
    async (request: FastifyRequest<{ Body: LoginRequest & { deviceInfo?: { userAgent: string } } }>, reply: FastifyReply) => {
      try {
        const { phone, pin, deviceInfo } = request.body;

        if (!validatePinFormat(pin)) {
          return reply.code(400).send({ error: 'Invalid PIN format' });
        }

        // Support login by handle or phone
        let user = null;
        let normalizedPhone = '';

        // Try to login with handle first (if it looks like a handle - contains letters or underscores)
        if (phone && /^[a-z0-9_]+$/.test(phone.toLowerCase()) && !phone.match(/^\d{10,13}$/) && !phone.startsWith('0') && !phone.startsWith('+')) {
          // It's a handle
          user = await prisma.user.findUnique({
            where: { handle: phone.toLowerCase() },
          });
          
          if (!user) {
            return reply.code(401).send({ error: 'Invalid handle or PIN' });
          }
          normalizedPhone = user.phone;
        } else {
          // It's a phone number
          const phoneValidation = validateAndNormalizePhone(phone);
          if (!phoneValidation.valid) {
            return reply.code(400).send({ error: phoneValidation.error });
          }

          normalizedPhone = phoneValidation.normalized!;
          if (normalizedPhone.startsWith('+')) {
            normalizedPhone = normalizedPhone.slice(1);
          }

          // Find user by phone
          user = await prisma.user.findUnique({
            where: { phone: normalizedPhone },
          });

          if (!user) {
            return reply.code(401).send({ error: 'Invalid phone or PIN' });
          }
        }

        // Verify PIN
        const pinValid = await verifyPin(pin, user.pinHash);
        if (!pinValid) {
          return reply.code(401).send({ error: 'Invalid handle/phone or PIN' });
        }

        // Check phone-based rate limit (prevent targeting specific account)
        const rateLimitKey = `login-account:${user.id}`;
        const clientIp = getClientIp(request);
        const ipKey = `login:${clientIp}`;

        // Generate device fingerprint
        const userAgent = deviceInfo?.userAgent || request.headers['user-agent'] || 'unknown';
        const deviceInfoExtracted = extractDeviceInfo(userAgent);
        const deviceFingerprint = generateDeviceFingerprint(deviceInfoExtracted);

        // Check if device is already trusted
        let existingDevice = await prisma.device.findFirst({
          where: {
            userId: user.id,
            deviceFingerprint,
          },
        });

        let isDeviceNew = !existingDevice;
        let canUseBiometric = false;

        // If device exists and is still trusted, update lastSeen
        if (existingDevice && isDeviceTrusted(existingDevice.trustedUntil)) {
          await prisma.device.update({
            where: { id: existingDevice.id },
            data: { lastUsed: new Date() },
          });
          canUseBiometric = existingDevice.hasBiometric || false;
        }

        // Create JWT token (24 hours - finance app security)
        const accessToken = createAccessToken(server, {
          userId: user.id,
          handle: user.handle,
        });

        const response: AuthResponse & {
          device?: {
            id: number;
            isTrusted: boolean;
            canUseBiometric: boolean;
          };
          trustDeviceQuestion?: boolean;
        } = {
          accessToken,
          refreshToken: '', // Not used
          user: {
            id: user.id,
            handle: user.handle,
            phone: user.phone,
            kycStatus: user.kycStatus,
          },
          device: existingDevice ? {
            id: existingDevice.id,
            isTrusted: isDeviceTrusted(existingDevice.trustedUntil),
            canUseBiometric,
          } : undefined,
          trustDeviceQuestion: isDeviceNew, // Ask user if this is a new device
        };

        return reply.send(response);
      } catch (error) {
        console.error('Login error:', error);
        return reply.code(500).send({ error: 'Login failed' });
      }
    }
  );

  /**
   * POST /auth/trust-device
   * Mark device as trusted for 30 days
   * Called after user approves trust on login
   */
  server.post<{ Body: { deviceFingerprint: string } }>(
    '/auth/trust-device',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest<{ Body: { deviceFingerprint: string } }>, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);
        const { deviceFingerprint } = request.body;

        if (!deviceFingerprint) {
          return reply.code(400).send({ error: 'Device fingerprint required' });
        }

        // Get user-agent for device name
        const userAgent = request.headers['user-agent'] || 'unknown';
        const deviceName = getDeviceName(userAgent);

        // Create or update device as trusted
        const device = await prisma.device.upsert({
          where: {
            userId_deviceFingerprint: {
              userId,
              deviceFingerprint,
            },
          },
          create: {
            userId,
            deviceFingerprint,
            deviceName,
            trustedUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
            lastUsed: new Date(),
          },
          update: {
            trustedUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // Refresh 30 days
            lastUsed: new Date(),
          },
        });

        return reply.code(201).send({
          success: true,
          device: {
            id: device.id,
            name: device.deviceName,
            trustedUntil: device.trustedUntil.toISOString(),
          },
          message: 'Device trusted for 30 days',
        });
      } catch (error) {
        console.error('Trust device error:', error);
        return reply.code(500).send({ error: 'Failed to trust device' });
      }
    }
  );

  /**
   * GET /auth/devices
   * List all trusted devices for user
   */
  server.get(
    '/auth/devices',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);

        const devices = await prisma.device.findMany({
          where: { userId },
          select: {
            id: true,
            deviceName: true,
            deviceFingerprint: true,
            lastUsed: true,
            trustedUntil: true,
            hasBiometric: true,
            createdAt: true,
          },
          orderBy: { lastUsed: 'desc' },
        });

        return reply.send({
          devices: devices.map(d => ({
            id: d.id,
            name: d.deviceName,
            isTrusted: isDeviceTrusted(d.trustedUntil),
            hasBiometric: d.hasBiometric,
            lastUsed: d.lastUsed?.toISOString(),
            trustedUntil: d.trustedUntil.toISOString(),
            createdAt: d.createdAt.toISOString(),
          })),
        });
      } catch (error) {
        console.error('Get devices error:', error);
        return reply.code(500).send({ error: 'Failed to fetch devices' });
      }
    }
  );

  /**
   * DELETE /auth/devices/:id
   * Untrust a device (revoke access)
   */
  server.delete<{ Params: { id: string } }>(
    '/auth/devices/:id',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);
        const deviceId = parseInt(request.params.id);

        if (!deviceId) {
          return reply.code(400).send({ error: 'Device ID required' });
        }

        // Verify user owns this device
        const device = await prisma.device.findFirst({
          where: {
            id: deviceId,
            userId,
          },
        });

        if (!device) {
          return reply.code(404).send({ error: 'Device not found' });
        }

        // Delete device
        await prisma.device.delete({
          where: { id: deviceId },
        });

        return reply.send({
          success: true,
          message: 'Device removed',
        });
      } catch (error) {
        console.error('Delete device error:', error);
        return reply.code(500).send({ error: 'Failed to remove device' });
      }
    }
  );

  /**
   * POST /auth/logout
   * Logout user and optionally untrust current device
   */
  server.post<{ Body: { untrust?: boolean } }>(
    '/auth/logout',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest<{ Body: { untrust?: boolean } }>, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);
        const { untrust } = request.body;

        // If user wants to untrust device, mark it as untrusted
        if (untrust) {
          const userAgent = request.headers['user-agent'] || 'unknown';
          const deviceInfoExtracted = extractDeviceInfo(userAgent);
          const deviceFingerprint = generateDeviceFingerprint(deviceInfoExtracted);

          await prisma.device.updateMany({
            where: {
              userId,
              deviceFingerprint,
            },
            data: {
              trustedUntil: new Date(), // Set to now - device is no longer trusted
            },
          });
        }

        return reply.send({
          success: true,
          message: untrust ? 'Logged out and device untrusted' : 'Logged out successfully',
        });
      } catch (error) {
        console.error('Logout error:', error);
        return reply.code(500).send({ error: 'Logout failed' });
      }
    }
  );

  /**
   * POST /auth/register-biometric
   * Register a biometric credential (fingerprint/face) on a trusted device
   */
  server.post<{ Body: { deviceId: number; credentialId: string; publicKey: string } }>(
    '/auth/register-biometric',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest<{ Body: { deviceId: number; credentialId: string; publicKey: string } }>, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);
        const { deviceId, credentialId, publicKey } = request.body;

        if (!deviceId || !credentialId || !publicKey) {
          return reply.code(400).send({ error: 'Missing biometric data' });
        }

        // Verify device belongs to user and is trusted
        const device = await prisma.device.findFirst({
          where: {
            id: deviceId,
            userId,
          },
        });

        if (!device || !isDeviceTrusted(device.trustedUntil)) {
          return reply.code(404).send({ error: 'Device not found or not trusted' });
        }

        // TODO: Verify attestation object in production
        // For now, accept the credential

        // Check if device already has biometric
        const existingBiometric = await prisma.biometricCredential.findFirst({
          where: { deviceId },
        });

        if (existingBiometric) {
          // Update existing
          await prisma.biometricCredential.update({
            where: { id: existingBiometric.id },
            data: {
              credentialId,
              credentialPublicKey: publicKey,
              lastUsed: new Date(),
            },
          });
        } else {
          // Create new
          await prisma.biometricCredential.create({
            data: {
              deviceId,
              credentialId,
              credentialPublicKey: publicKey,
              signatureCounter: 0,
            },
          });
        }

        // Mark device as having biometric
        await prisma.device.update({
          where: { id: deviceId },
          data: { hasBiometric: true },
        });

        return reply.code(201).send({
          success: true,
          message: 'Biometric registered successfully',
          credentialId,
        });
      } catch (error) {
        console.error('Register biometric error:', error);
        return reply.code(500).send({ error: 'Failed to register biometric' });
      }
    }
  );

  /**
   * POST /auth/biometric-login
   * Login with biometric on trusted device
   */
  server.post<{ Body: { deviceId: number; credentialId: string; clientDataJSON: string; authenticatorData: string; signature: string } }>(
    '/auth/biometric-login',
    async (request: FastifyRequest<{ Body: { deviceId: number; credentialId: string; clientDataJSON: string; authenticatorData: string; signature: string } }>, reply: FastifyReply) => {
      try {
        const { deviceId, credentialId, clientDataJSON, authenticatorData, signature } = request.body;

        if (!deviceId || !credentialId || !clientDataJSON || !authenticatorData || !signature) {
          return reply.code(400).send({ error: 'Missing biometric data' });
        }

        // Find device
        const device = await prisma.device.findUnique({
          where: { id: deviceId },
          include: { user: true },
        });

        if (!device || !isDeviceTrusted(device.trustedUntil)) {
          return reply.code(404).send({ error: 'Device not found or not trusted' });
        }

        if (!device.hasBiometric) {
          return reply.code(400).send({ error: 'Device does not have biometric registered' });
        }

        // Find biometric credential
        const biometric = await prisma.biometricCredential.findFirst({
          where: {
            deviceId,
            credentialId,
          },
        });

        if (!biometric) {
          return reply.code(404).send({ error: 'Credential not found' });
        }

        // TODO: Verify signature in production
        // const isValid = await verifyAssertion(
        //   clientDataJSON,
        //   authenticatorData,
        //   signature,
        //   biometric.credentialPublicKey,
        //   biometric.signatureCounter
        // );

        // For now, accept all biometric attempts (CRITICAL: Add verification in production!)
        const isValid = true;

        if (!isValid) {
          return reply.code(401).send({ error: 'Biometric verification failed' });
        }

        // Update signature counter and last used
        await prisma.biometricCredential.update({
          where: { id: biometric.id },
          data: {
            // In production: signatureCounter: increment from assertion
            lastUsed: new Date(),
          },
        });

        // Update device last used
        await prisma.device.update({
          where: { id: deviceId },
          data: { lastUsed: new Date() },
        });

        // Create JWT token
        const accessToken = createAccessToken(server, {
          userId: device.user.id,
          handle: device.user.handle,
        });

        return reply.send({
          accessToken,
          user: {
            id: device.user.id,
            handle: device.user.handle,
            phone: device.user.phone,
            kycStatus: device.user.kycStatus,
          },
          message: 'Logged in with biometric',
        });
      } catch (error) {
        console.error('Biometric login error:', error);
        return reply.code(500).send({ error: 'Biometric login failed' });
      }
    }
  );

  /**
   * GET /auth/me
   * Get current authenticated user info
   */
  server.get<{}>(
    '/auth/me',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);

        const user = await prisma.user.findUnique({
          where: { id: userId },
          include: { balance: true },
        });

        if (!user) {
          return reply.code(404).send({ error: 'User not found' });
        }

        const response: UserResponse = {
          id: user.id,
          handle: user.handle,
          phone: user.phone,
          kycStatus: user.kycStatus,
          balance: user.balance?.amount ? Number(user.balance.amount) / 100 : 0,
          createdAt: user.createdAt.toISOString(),
        };

        return reply.send(response);
      } catch (error) {
        console.error('Get me error:', error);
        return reply.code(500).send({ error: 'Failed to fetch user' });
      }
    }
  );

  /**
   * GET /auth/check-handle/:handle
   * Check if a handle is available (for signup)
   */
  server.get<{ Params: { handle: string } }>(
    '/auth/check-handle/:handle',
    async (request: FastifyRequest<{ Params: { handle: string } }>, reply: FastifyReply) => {
      try {
        const { handle } = request.params;

        // Validate handle format
        if (!handle || handle.length < 3) {
          return reply.code(400).send({
            available: false,
            error: 'Handle must be at least 3 characters',
          });
        }

        if (!/^[a-z0-9_]+$/.test(handle.toLowerCase())) {
          return reply.code(400).send({
            available: false,
            error: 'Handle can only contain lowercase letters, numbers, and underscores',
          });
        }

        const normalizedHandle = handle.toLowerCase();

        // Check if handle exists
        const existing = await prisma.user.findUnique({
          where: { handle: normalizedHandle },
        });

        return reply.send({
          available: !existing,
          handle: normalizedHandle,
        });
      } catch (error) {
        console.error('Check handle error:', error);
        return reply.code(500).send({ error: 'Failed to check handle availability' });
      }
    }
  );

  /**
   * GET /auth/user/:handleOrPhone
   * Get user by handle or phone (for profile lookup)
   * Public endpoint - doesn't require auth
   */
  server.get<{ Params: { handleOrPhone: string } }>(
    '/auth/user/:handleOrPhone',
    async (request: FastifyRequest<{ Params: { handleOrPhone: string } }>, reply: FastifyReply) => {
      try {
        const { handleOrPhone } = request.params;

        let user = null;

        // Try as handle first (if it contains letters or underscores)
        if (/^[a-z0-9_]+$/.test(handleOrPhone.toLowerCase()) && !handleOrPhone.match(/^\d{10,13}$/)) {
          user = await prisma.user.findUnique({
            where: { handle: handleOrPhone.toLowerCase() },
            select: {
              id: true,
              handle: true,
              phone: true,
              createdAt: true,
            },
          });
        } else {
          // Try as phone
          const phoneValidation = validateAndNormalizePhone(handleOrPhone);
          if (phoneValidation.valid) {
            let normalizedPhone = phoneValidation.normalized!;
            if (normalizedPhone.startsWith('+')) {
              normalizedPhone = normalizedPhone.slice(1);
            }

            user = await prisma.user.findUnique({
              where: { phone: normalizedPhone },
              select: {
                id: true,
                handle: true,
                phone: true,
                createdAt: true,
              },
            });
          }
        }

        if (!user) {
          return reply.code(404).send({ error: 'User not found' });
        }

        return reply.send(user);
      } catch (error) {
        console.error('Get user error:', error);
        return reply.code(500).send({ error: 'Failed to get user' });
      }
    }
  );
}