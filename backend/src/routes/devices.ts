/**
 * Device Management Routes
 * Allows users to manage trusted devices and sessions
 */

import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { verifyAuth, getUserId } from '../utils/auth';
import { getPrisma } from '../utils/prisma';
import { isDeviceTrusted, getDaysRemainingForTrust } from '../utils/device';

export async function deviceRoutes(server: FastifyInstance) {
  const prisma = getPrisma();

  /**
   * GET /devices
   * List all devices for authenticated user
   */
  server.get(
    '/devices',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);

        const devices = await prisma.device.findMany({
          where: { userId },
          include: {
            biometricCredentials: {
              select: { id: true, lastUsed: true },
            },
          },
          orderBy: { lastUsed: 'desc' },
        });

        return reply.send({
          devices: devices.map((device) => ({
            id: device.id,
            name: device.deviceName,
            isTrusted: isDeviceTrusted(device.trustedUntil),
            daysRemaining: getDaysRemainingForTrust(device.trustedUntil),
            hasBiometric: device.hasBiometric,
            biometricCount: device.biometricCredentials.length,
            lastUsed: device.lastUsed?.toISOString(),
            trustedUntil: device.trustedUntil.toISOString(),
            createdAt: device.createdAt.toISOString(),
          })),
          totalDevices: devices.length,
          trustedDevices: devices.filter((d) => isDeviceTrusted(d.trustedUntil)).length,
        });
      } catch (error) {
        console.error('Get devices error:', error);
        return reply.code(500).send({ error: 'Failed to fetch devices' });
      }
    }
  );

  /**
   * PATCH /devices/:id
   * Update device details (name, trust settings)
   */
  server.patch<{ Params: { id: string }; Body: { name?: string; extendTrust?: boolean } }>(
    '/devices/:id',
    { onRequest: [verifyAuth] },
    async (
      request: FastifyRequest<{ Params: { id: string }; Body: { name?: string; extendTrust?: boolean } }>,
      reply: FastifyReply
    ) => {
      try {
        const userId = getUserId(request);
        const deviceId = parseInt(request.params.id);
        const { name, extendTrust } = request.body;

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

        // Update device
        const updates: any = {};
        if (name) {
          updates.deviceName = name;
        }
        if (extendTrust === true) {
          updates.trustedUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 more days
        }

        const updated = await prisma.device.update({
          where: { id: deviceId },
          data: updates,
          include: {
            biometricCredentials: {
              select: { id: true },
            },
          },
        });

        return reply.send({
          success: true,
          device: {
            id: updated.id,
            name: updated.deviceName,
            isTrusted: isDeviceTrusted(updated.trustedUntil),
            daysRemaining: getDaysRemainingForTrust(updated.trustedUntil),
            hasBiometric: updated.hasBiometric,
            trustedUntil: updated.trustedUntil.toISOString(),
          },
          message: extendTrust ? 'Device trust extended for 30 days' : 'Device updated',
        });
      } catch (error) {
        console.error('Update device error:', error);
        return reply.code(500).send({ error: 'Failed to update device' });
      }
    }
  );

  /**
   * DELETE /devices/:id
   * Untrust/remove a device
   */
  server.delete<{ Params: { id: string } }>(
    '/devices/:id',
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

        // Delete device and all biometric credentials
        await prisma.device.delete({
          where: { id: deviceId },
        });

        return reply.send({
          success: true,
          message: 'Device removed. You will need to login again on this device.',
        });
      } catch (error) {
        console.error('Delete device error:', error);
        return reply.code(500).send({ error: 'Failed to remove device' });
      }
    }
  );

  /**
   * POST /devices/logout-all
   * Logout from all devices (untrust all devices)
   */
  server.post(
    '/devices/logout-all',
    { onRequest: [verifyAuth] },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const userId = getUserId(request);

        // Untrust all devices by setting trustedUntil to now
        await prisma.device.updateMany({
          where: { userId },
          data: {
            trustedUntil: new Date(),
          },
        });

        return reply.send({
          success: true,
          message: 'Logged out from all devices. You will need to login again.',
        });
      } catch (error) {
        console.error('Logout all error:', error);
        return reply.code(500).send({ error: 'Failed to logout from all devices' });
      }
    }
  );

  /**
   * DELETE /devices/:id/biometric
   * Remove biometric from a device
   */
  server.delete<{ Params: { id: string } }>(
    '/devices/:id/biometric',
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

        // Delete all biometric credentials for this device
        await prisma.biometricCredential.deleteMany({
          where: { deviceId },
        });

        // Update device to remove biometric flag
        const updated = await prisma.device.update({
          where: { id: deviceId },
          data: { hasBiometric: false },
        });

        return reply.send({
          success: true,
          message: 'Biometric removed from device',
          device: {
            id: updated.id,
            name: updated.deviceName,
            hasBiometric: updated.hasBiometric,
          },
        });
      } catch (error) {
        console.error('Delete biometric error:', error);
        return reply.code(500).send({ error: 'Failed to remove biometric' });
      }
    }
  );

  /**
   * GET /devices/:id/activity
   * Get login activity for a specific device
   */
  server.get<{ Params: { id: string } }>(
    '/devices/:id/activity',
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

        // Get last used time and other activity
        const biometricActivity = await prisma.biometricCredential.findMany({
          where: { deviceId },
          select: {
            id: true,
            lastUsed: true,
            createdAt: true,
          },
          orderBy: { lastUsed: 'desc' },
        });

        return reply.send({
          device: {
            id: device.id,
            name: device.deviceName,
            lastUsed: device.lastUsed?.toISOString(),
            createdAt: device.createdAt.toISOString(),
          },
          biometricActivity: biometricActivity.map((b) => ({
            lastUsed: b.lastUsed?.toISOString(),
            registeredAt: b.createdAt.toISOString(),
          })),
        });
      } catch (error) {
        console.error('Get activity error:', error);
        return reply.code(500).send({ error: 'Failed to fetch activity' });
      }
    }
  );
}