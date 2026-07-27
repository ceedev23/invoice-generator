import { NextRequest, NextResponse } from 'next/server';
import { RATE_LIMITS, memoryRateLimit } from '@/lib/security/rate-limit';
import { getClientIp, isSuspiciousPath, rateLimitHeaders } from '@/lib/security/request';

export const config = {
  matcher: [
    /*
     * Match all paths except Next static assets and image optimization.
     * Static long-cache headers are applied via vercel.json.
     */
    '/((?!_next/static|_next/image|favicon.ico|icons/|manifest.webmanifest).*)',
  ],
};

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isSuspiciousPath(pathname)) {
    return new NextResponse(null, { status: 404 });
  }

  const ip = getClientIp(request);
  const isApi = pathname.startsWith('/api/');
  const isAuthApi = pathname.startsWith('/api/auth/');

  const preset = isAuthApi
    ? RATE_LIMITS.auth
    : isApi
      ? RATE_LIMITS.api
      : RATE_LIMITS.global;

  const bucket = isAuthApi ? 'auth' : isApi ? 'api' : 'global';
  // Edge-safe in-memory shield; API routes add durable Supabase limits when configured
  const result = memoryRateLimit(`${bucket}:${ip}`, preset.limit, preset.windowMs);

  if (!result.success) {
    const retryAfter = Math.max(1, Math.ceil((result.reset - Date.now()) / 1000));
    return new NextResponse(
      JSON.stringify({
        error: 'Too many requests. Please try again shortly.',
      }),
      {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
          'Retry-After': String(retryAfter),
          ...rateLimitHeaders(result),
        },
      }
    );
  }

  const response = NextResponse.next();

  if (isApi || !pathname.includes('.')) {
    response.headers.set('Cache-Control', 'private, no-store, max-age=0, must-revalidate');
  }

  Object.entries(rateLimitHeaders(result)).forEach(([key, value]) => {
    response.headers.set(key, value);
  });

  response.headers.delete('X-Powered-By');

  return response;
}
