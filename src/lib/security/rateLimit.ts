import { NextRequest, NextResponse } from 'next/server';

/**
 * In-memory sliding-window rate limiter
 * Protects against brute-force, DoS, and checkout preference spamming.
 */

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

const rateLimitStore = new Map<string, RateLimitRecord>();

// Clean expired records every 5 minutes
setInterval(() => {
  const now = Date.now();
  rateLimitStore.forEach((record, key) => {
    if (now > record.resetTime) {
      rateLimitStore.delete(key);
    }
  });
}, 300000);

export function rateLimit(
  req: NextRequest,
  limit: number = 10,
  windowMs: number = 60000 // 1 minute
): { success: boolean; remaining: number } {
  // Extract client IP address safely
  const forwardedFor = req.headers.get('x-forwarded-for');
  const realIp = req.headers.get('x-real-ip');
  const ip = (forwardedFor ? forwardedFor.split(',')[0].trim() : realIp) || '127.0.0.1';

  const routeKey = `${ip}:${req.nextUrl.pathname}`;
  const now = Date.now();
  const record = rateLimitStore.get(routeKey);

  if (!record || now > record.resetTime) {
    rateLimitStore.set(routeKey, {
      count: 1,
      resetTime: now + windowMs,
    });
    return { success: true, remaining: limit - 1 };
  }

  if (record.count >= limit) {
    return { success: false, remaining: 0 };
  }

  record.count += 1;
  return { success: true, remaining: limit - record.count };
}
