import { createHash } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export interface RateLimitConfig {
  maxAttempts: number;
  windowMs: number;
}

export const RATE_LIMITS = {
  login: { maxAttempts: 5, windowMs: 15 * 60 * 1000 },       // 5 attempts per 15 min
  apiReviews: { maxAttempts: 10, windowMs: 60 * 1000 },       // 10 per minute
  adminLogin: { maxAttempts: 5, windowMs: 15 * 60 * 1000 },   // 5 per 15 min
  tracking: { maxAttempts: 60, windowMs: 60 * 1000 },          // 60 events per minute
} as const;

let lastCleanupAt = 0;

export async function checkRateLimit(
  key: string,
  config: RateLimitConfig
): Promise<{ allowed: boolean; remainingAttempts: number; resetInMs: number }> {
  const now = Date.now();
  const bucketKey = createHash('sha256').update(key).digest('hex');
  const resetAt = new Date(now + config.windowMs);
  const currentTime = new Date(now);

  const [entry] = await prisma.$queryRaw<{ count: number; resetAt: Date }[]>(
    Prisma.sql`
      INSERT INTO "RateLimitBucket" ("key", "count", "resetAt")
      VALUES (${bucketKey}, 1, ${resetAt})
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE
          WHEN "RateLimitBucket"."resetAt" <= ${currentTime} THEN 1
          ELSE "RateLimitBucket"."count" + 1
        END,
        "resetAt" = CASE
          WHEN "RateLimitBucket"."resetAt" <= ${currentTime} THEN ${resetAt}
          ELSE "RateLimitBucket"."resetAt"
        END
      RETURNING "count", "resetAt"
    `
  );

  if (now - lastCleanupAt > 5 * 60 * 1000) {
    lastCleanupAt = now;
    await prisma.rateLimitBucket.deleteMany({
      where: { resetAt: { lt: currentTime } },
    });
  }

  const resetInMs = Math.max(0, entry.resetAt.getTime() - now);
  return {
    allowed: entry.count <= config.maxAttempts,
    remainingAttempts: Math.max(0, config.maxAttempts - entry.count),
    resetInMs,
  };
}

export function getRateLimitKey(prefix: string, identifier: string): string {
  return `${prefix}:${identifier}`;
}
