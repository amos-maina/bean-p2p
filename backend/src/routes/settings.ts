/**
 * User Settings Routes
 * Handles user preferences, PIN changes, and account settings
 */

import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { verifyAuth, getUserId } from '../utils/auth';
import { getPrisma } from '../utils/prisma';
import { hashPin, verifyPin } from '../utils/hash';

export async function settingsRoutes(server: FastifyInstance) {
  const prisma = getPrisma();

  /**
   * GET /settings
   * Get user settings and preferences
   */
  server.get(
    '/settings',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);

        const user = await prisma.user.findUnique({
          where: { id: userId },
          select: {
            id: true,
            handle: true,
            phone: true,
            kycStatus: true,
            linkedMpesa: true,
            linkedAirtel: true,
            balance: {
              select: { amount: true },
            },
            devices: {
              select: { id: true, deviceName: true, trustedUntil: true, hasBiometric: true },
            },
          },
        });

        if (!user) {
          return reply.code(404).send({ error: 'User not found' });
        }

        // Import phone formatting utilities
        const { maskPhoneNumber } = await import('../utils/phone');

        return reply.send({
          user: {
            id: user.id,
            handle: user.handle,
            phone: user.phone,
            kycStatus: user.kycStatus,
            balance: user.balance?.amount ? Number(user.balance.amount) / 100 : 0,
            linkedMpesa: user.linkedMpesa ? maskPhoneNumber(user.linkedMpesa) : null,
            linkedAirtel: user.linkedAirtel ? maskPhoneNumber(user.linkedAirtel) : null,
          },
          devices: {
            total: user.devices.length,
            trusted: user.devices.filter((d) => new Date(d.trustedUntil) > new Date()).length,
            list: user.devices.map((d) => ({
              id: d.id,
              name: d.deviceName,
              hasBiometric: d.hasBiometric,
              isTrusted: new Date(d.trustedUntil) > new Date(),
            })),
          },
          dailyLimit: 150000,
        });
      } catch (error) {
        console.error('Get settings error:', error);
        return reply.code(500).send({ error: 'Failed to fetch settings' });
      }
    }
  );

  /**
   * PATCH /settings/profile
   * Update user profile (handle, linked phones)
   */
  server.patch<{ Body: { handle?: string; linkedMpesa?: string; linkedAirtel?: string } }>(
    '/settings/profile',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest<{ Body: { handle?: string; linkedMpesa?: string; linkedAirtel?: string } }>, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);
        const { handle, linkedMpesa, linkedAirtel } = request.body;

        const updateData: any = {};

        // Update handle if provided
        if (handle !== undefined) {
          const trimmed = handle?.trim();
          if (!trimmed || trimmed.length === 0) {
            return reply.code(400).send({ error: 'Handle cannot be empty' });
          }

          if (trimmed.length < 3 || trimmed.length > 50) {
            return reply.code(400).send({ error: 'Handle must be between 3 and 50 characters' });
          }

          // Check if handle is alphanumeric and only underscores allowed
          if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) {
            return reply.code(400).send({ error: 'Handle can only contain letters, numbers, and underscores' });
          }

          // Check if handle already exists
          const existingHandle = await prisma.user.findUnique({
            where: { handle: trimmed },
          });

          if (existingHandle && existingHandle.id !== userId) {
            return reply.code(400).send({ error: 'This handle is already taken' });
          }

          updateData.handle = trimmed;
        }

        // Update linked M-Pesa if provided
        if (linkedMpesa !== undefined) {
          if (linkedMpesa) {
            const { normalizePhoneToDigits, isValidKenyanPhone } = await import('../utils/phone');
            const normalized = normalizePhoneToDigits(linkedMpesa);

            if (!isValidKenyanPhone(normalized)) {
              return reply.code(400).send({ error: 'Invalid M-Pesa phone number' });
            }

            updateData.linkedMpesa = normalized;
          } else {
            updateData.linkedMpesa = null;
          }
        }

        // Update linked Airtel if provided
        if (linkedAirtel !== undefined) {
          if (linkedAirtel) {
            const { normalizePhoneToDigits, isValidKenyanPhone } = await import('../utils/phone');
            const normalized = normalizePhoneToDigits(linkedAirtel);

            if (!isValidKenyanPhone(normalized)) {
              return reply.code(400).send({ error: 'Invalid Airtel Money phone number' });
            }

            updateData.linkedAirtel = normalized;
          } else {
            updateData.linkedAirtel = null;
          }
        }

        if (Object.keys(updateData).length === 0) {
          return reply.code(400).send({ error: 'No fields to update' });
        }

        const updatedUser = await prisma.user.update({
          where: { id: userId },
          data: updateData,
          select: {
            id: true,
            handle: true,
            phone: true,
            linkedMpesa: true,
            linkedAirtel: true,
          },
        });

        return reply.send({
          success: true,
          message: 'Profile updated successfully',
          user: updatedUser,
        });
      } catch (error) {
        console.error('Update profile error:', error);
        return reply.code(500).send({ error: 'Failed to update profile' });
      }
    }
  );

  /**
   * POST /settings/change-pin
   * Change user's PIN
   */
  server.post<{ Body: { oldPin: string; newPin: string; confirmPin: string } }>(
    '/settings/change-pin',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest<{ Body: { oldPin: string; newPin: string; confirmPin: string } }>, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);
        const { oldPin, newPin, confirmPin } = request.body;

        // Validate input
        if (!oldPin || !newPin || !confirmPin) {
          return reply.code(400).send({ error: 'All fields are required' });
        }

        if (newPin.length !== 6 || !/^\d{6}$/.test(newPin)) {
          return reply.code(400).send({ error: 'New PIN must be exactly 6 digits' });
        }

        if (newPin !== confirmPin) {
          return reply.code(400).send({ error: 'New PIN and confirmation do not match' });
        }

        if (oldPin === newPin) {
          return reply.code(400).send({ error: 'New PIN must be different from current PIN' });
        }

        // Get user and verify old PIN
        const user = await prisma.user.findUnique({
          where: { id: userId },
        });

        if (!user) {
          return reply.code(404).send({ error: 'User not found' });
        }

        // Verify old PIN
        const oldPinValid = await verifyPin(oldPin, user.pinHash);
        if (!oldPinValid) {
          return reply.code(401).send({ error: 'Current PIN is incorrect' });
        }

        // Hash new PIN
        const newPinHash = await hashPin(newPin);

        // Update PIN
        await prisma.user.update({
          where: { id: userId },
          data: { pinHash: newPinHash },
        });

        return reply.send({
          success: true,
          message: 'PIN updated successfully',
        });
      } catch (error) {
        console.error('Change PIN error:', error);
        return reply.code(500).send({ error: 'Failed to change PIN' });
      }
    }
  );

  /**
   * GET /settings/limits
   * Get user transaction limits
   */
  server.get(
    '/settings/limits',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);

        // Get today's transactions to calculate remaining limit
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const todayTransfers = await prisma.transactionRecord.aggregate({
          where: {
            fromId: userId,
            type: 'transfer',
            status: 'completed',
            createdAt: {
              gte: today,
            },
          },
          _sum: {
            amount: true,
          },
        });

        const dailyLimit = 150000 * 100; // 150,000 KES in cents
        const usedToday = todayTransfers._sum.amount || BigInt(0);
        const remainingToday = dailyLimit - Number(usedToday);

        return reply.send({
          dailyLimit: {
            amount: 150000,
            currency: 'KES',
          },
          used: {
            amount: Number(usedToday) / 100,
            currency: 'KES',
          },
          remaining: {
            amount: Math.max(0, remainingToday) / 100,
            currency: 'KES',
          },
          resetAt: new Date(today.getTime() + 24 * 60 * 60 * 1000).toISOString(),
        });
      } catch (error) {
        console.error('Get limits error:', error);
        return reply.code(500).send({ error: 'Failed to fetch limits' });
      }
    }
  );

  /**
   * PATCH /settings/preferences
   * Update user preferences
   */
  server.patch<{ Body: { notificationsEnabled?: boolean; offlineModeEnabled?: boolean; theme?: string } }>(
    '/settings/preferences',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest<{ Body: { notificationsEnabled?: boolean; offlineModeEnabled?: boolean; theme?: string } }>, reply: FastifyReply) => {
      try {
        // For now, these are client-side only preferences
        // In production, you'd want to store these in the database
        return reply.send({
          success: true,
          message: 'Preferences updated',
          preferences: request.body,
        });
      } catch (error) {
        console.error('Update preferences error:', error);
        return reply.code(500).send({ error: 'Failed to update preferences' });
      }
    }
  );

  /**
   * GET /settings/kyc
   * Get KYC status
   */
  server.get(
    '/settings/kyc',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);

        const user = await prisma.user.findUnique({
          where: { id: userId },
          select: { kycStatus: true },
        });

        if (!user) {
          return reply.code(404).send({ error: 'User not found' });
        }

        return reply.send({
          kycStatus: user.kycStatus,
          verified: user.kycStatus === 'verified',
          message:
            user.kycStatus === 'verified'
              ? 'Your account is KYC verified'
              : 'Your account requires KYC verification',
        });
      } catch (error) {
        console.error('Get KYC error:', error);
        return reply.code(500).send({ error: 'Failed to fetch KYC status' });
      }
    }
  );

  /**
   * POST /settings/kyc/initiate
   * Start KYC verification process
   */
  server.post(
    '/settings/kyc/initiate',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);

        // For now, just update status to pending
        // In production, integrate with KYC provider
        await prisma.user.update({
          where: { id: userId },
          data: { kycStatus: 'pending' },
        });

        return reply.send({
          success: true,
          message: 'KYC verification initiated. Please check your email for instructions.',
          kycStatus: 'pending',
        });
      } catch (error) {
        console.error('Initiate KYC error:', error);
        return reply.code(500).send({ error: 'Failed to initiate KYC' });
      }
    }
  );
}