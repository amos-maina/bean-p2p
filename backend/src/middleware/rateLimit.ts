
import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';

// Simple in-memory store (use Redis in production)
interface RateLimitEntry {
  count: number;
  resetAt: number;
}

class RateLimiter {
  private store: Map<string, RateLimitEntry> = new Map();
  private cleanup: NodeJS.Timeout | null = null;

  constructor() {
    // Clean up expired entries every 5 minutes
    this.cleanup = setInterval(() => {
      this.cleanupExpired();
    }, 5 * 60 * 1000);
  }

  /**
   * Check if request is allowed
   * Returns { allowed: boolean, remaining: number, retryAfter: number }
   */
  check(
    key: string,
    maxAttempts: number,
    windowMs: number
  ): { allowed: boolean; remaining: number; retryAfter: number } {
    const now = Date.now();
    const entry = this.store.get(key);

    // New or expired entry
    if (!entry || entry.resetAt <= now) {
      this.store.set(key, {
        count: 1,
        resetAt: now + windowMs,
      });
      return {
        allowed: true,
        remaining: maxAttempts - 1,
        retryAfter: 0,
      };
    }

    // Increment existing entry
    entry.count++;

    const allowed = entry.count <= maxAttempts;
    const remaining = Math.max(0, maxAttempts - entry.count);
    const retryAfter = allowed ? 0 : Math.ceil((entry.resetAt - now) / 1000);

    return { allowed, remaining, retryAfter };
  }

  /**
   * Reset rate limit for a key (e.g., after successful login)
   */
  reset(key: string): void {
    this.store.delete(key);
  }

  /**
   * Clean up expired entries
   */
  private cleanupExpired(): void {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (entry.resetAt <= now) {
        this.store.delete(key);
      }
    }
  }

  /**
   * Destroy cleanup interval
   */
  destroy(): void {
    if (this.cleanup) {
      clearInterval(this.cleanup);
      this.cleanup = null;
    }
  }
}

// Global instance
let limiter: RateLimiter | null = null;

export function getRateLimiter(): RateLimiter {
  if (!limiter) {
    limiter = new RateLimiter();
  }
  return limiter;
}

export function destroyRateLimiter(): void {
  if (limiter) {
    limiter.destroy();
    limiter = null;
  }
}

/**
 * Get IP address from request
 * Handles proxy headers (X-Forwarded-For, CF-Connecting-IP, etc.)
 */
export function getClientIp(request: FastifyRequest): string {
  const forwarded = request.headers['x-forwarded-for'];
  if (forwarded) {
    return Array.isArray(forwarded) ? forwarded[0] : forwarded.split(',')[0];
  }

  const cloudflare = request.headers['cf-connecting-ip'];
  if (cloudflare) {
    return Array.isArray(cloudflare) ? cloudflare[0] : cloudflare;
  }

  return request.socket.remoteAddress || 'unknown';
}

/**
 * Create rate limit middleware
 * @param maxAttempts - Max attempts allowed
 * @param windowMs - Time window in milliseconds
 * @param keyGenerator - Function to generate rate limit key
 */
export function createRateLimitMiddleware(
  maxAttempts: number,
  windowMs: number,
  keyGenerator: (request: FastifyRequest) => string
) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const limiter = getRateLimiter();
    const key = keyGenerator(request);
    const result = limiter.check(key, maxAttempts, windowMs);

    // Add rate limit headers
    reply.header('X-RateLimit-Limit', maxAttempts.toString());
    reply.header('X-RateLimit-Remaining', result.remaining.toString());
    reply.header('X-RateLimit-Reset', (Date.now() + windowMs).toString());

    if (!result.allowed) {
      reply.header('Retry-After', result.retryAfter.toString());
      return reply.code(429).send({
        error: `Too many attempts. Please try again in ${result.retryAfter} seconds.`,
        retryAfter: result.retryAfter,
      });
    }
  };
}

/**
 * Limit login attempts: 10 per 15 minutes per IP
 */
export const loginRateLimit = createRateLimitMiddleware(
  10,
  15 * 60 * 1000, // 15 minutes
  (request) => `login:${getClientIp(request)}`
);

/**
 * Limit login attempts: 5 per 15 minutes per phone
 */
export const loginPhoneRateLimit = (
  maxAttempts: number = 5,
  windowMs: number = 15 * 60 * 1000
) => {
  return createRateLimitMiddleware(
    maxAttempts,
    windowMs,
    (request) => {
      const body = request.body as any;
      return `login-phone:${body?.phone || 'unknown'}`;
    }
  );
};

/**
 * Limit biometric attempts: 5 per minute per device
 */
export const biometricRateLimit = createRateLimitMiddleware(
  5,
  60 * 1000, // 1 minute
  (request) => {
    const body = request.body as any;
    return `biometric:${body?.deviceId || 'unknown'}`;
  }
);

/**
 * Limit transfer attempts: 100 per day per user
 */
export const transferRateLimit = (
  maxAttempts: number = 100,
  windowMs: number = 24 * 60 * 60 * 1000
) => {
  return createRateLimitMiddleware(
    maxAttempts,
    windowMs,
    (request) => {
      // Will be applied after authentication
      // userId comes from JWT
      const user = request.user as any;
      return `transfer:${user?.userId || 'unknown'}`;
    }
  );
};

/**
 * Limit API requests: 1000 per hour per IP
 */
export const apiRateLimit = createRateLimitMiddleware(
  1000,
  60 * 60 * 1000, // 1 hour
  (request) => `api:${getClientIp(request)}`
);

/**
 * Reset rate limit (call after successful authentication)
 */
export function resetRateLimit(key: string): void {
  const limiter = getRateLimiter();
  limiter.reset(key);
}