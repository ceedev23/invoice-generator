import { NextRequest } from 'next/server';
import { corsPreflightResponse, jsonNoStore } from '@/lib/security/cors';
import { RATE_LIMITS, isSupabaseRateLimitConfigured } from '@/lib/security/rate-limit';
import { rateLimitDurable } from '@/lib/security/rate-limit-durable';
import { getClientIp, rateLimitHeaders } from '@/lib/security/request';

export const runtime = 'nodejs';

/**
 * Health check — no secrets, no-store, rate-limited, restricted CORS.
 * Use for uptime monitors; does not vary response body by User-Agent.
 */
export async function OPTIONS(request: NextRequest) {
  return corsPreflightResponse(request);
}

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const limited = await rateLimitDurable(
    `health:${ip}`,
    RATE_LIMITS.api.limit,
    RATE_LIMITS.api.windowMs
  );

  if (!limited.success) {
    const response = jsonNoStore(
      request,
      { error: 'Too many requests' },
      { status: 429 }
    );
    Object.entries(rateLimitHeaders(limited)).forEach(([k, v]) =>
      response.headers.set(k, v)
    );
    return response;
  }

  const response = jsonNoStore(request, {
    ok: true,
    service: 'invoice-generator',
    rateLimitBackend: isSupabaseRateLimitConfigured() ? 'supabase' : 'memory',
    timestamp: new Date().toISOString(),
  });
  Object.entries(rateLimitHeaders(limited)).forEach(([k, v]) =>
    response.headers.set(k, v)
  );
  return response;
}
