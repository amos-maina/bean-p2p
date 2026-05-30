import jwt from '@fastify/jwt';
import type { FastifyInstance } from 'fastify';

declare module 'fastify' {
  interface FastifyInstance {
    jwt: jwt.FastifyJWT;
  }

  interface FastifyRequest {
    user?: {
      userId: number;
      handle: string;
    };
  }
}

export async function registerJWT(server: FastifyInstance) {
  server.register(jwt, {
    secret: process.env.JWT_SECRET || 'default-secret-change-me',
    sign: {
      expiresIn: process.env.JWT_EXPIRATION || '15m',
    },
  });
}

export interface TokenPayload {
  userId: number;
  handle: string;
  iat?: number;
  exp?: number;
}

export function createAccessToken(server: FastifyInstance, payload: Omit<TokenPayload, 'iat' | 'exp'>) {
  return server.jwt.sign(payload);
}