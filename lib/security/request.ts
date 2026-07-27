import { NextRequest } from 'next/server';

/** Best-effort client IP for rate limiting (Vercel / proxies). */
export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }

  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp.trim();

  return 'unknown';
}

/** Reject obviously malicious path probes early. */
export function isSuspiciousPath(pathname: string): boolean {
  const lower = pathname.toLowerCase();
  const blocked = [
    '/.env',
    '/.git',
    '/wp-admin',
    '/wp-login',
    '/phpmyadmin',
    '/.aws',
    '/server-status',
    '/actuator',
  ];
  return blocked.some((p) => lower === p || lower.startsWith(`${p}/`));
}

export function rateLimitHeaders(result: {
  limit: number;
  remaining: number;
  reset: number;
}): Record<string, string> {
  return {
    'X-RateLimit-Limit': String(result.limit),
    'X-RateLimit-Remaining': String(result.remaining),
    'X-RateLimit-Reset': String(Math.ceil(result.reset / 1000)),
  };
}
