import type { FastifyRequest, FastifyReply } from 'fastify';

/**
 * Middleware to verify JWT token is present and valid
 * Attaches user info to request.user
 */
export async function verifyAuth(request: FastifyRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify();
  } catch (error) {
    reply.code(401).send({ error: 'Unauthorized' });
  }
}

/**
 * Extract user ID from authenticated request
 */
export function getUserId(request: FastifyRequest): number {
  const user = request.user as any;
  return user.userId;
}

/**
 * Extract handle from authenticated request
 */
export function getHandle(request: FastifyRequest): string {
  const user = request.user as any;
  return user.handle;
}

