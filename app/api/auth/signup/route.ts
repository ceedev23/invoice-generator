import { NextRequest } from 'next/server';
import { corsPreflightResponse, jsonNoStore } from '@/lib/security/cors';
import { RATE_LIMITS } from '@/lib/security/rate-limit';
import { rateLimitDurable } from '@/lib/security/rate-limit-durable';
import { getClientIp, rateLimitHeaders } from '@/lib/security/request';
import { createServerSupabase, isSupabaseConfigured } from '@/lib/supabase/server';

export const runtime = 'nodejs';

type AuthBody = {
  email?: string;
  password?: string;
};

function parseBody(raw: unknown): AuthBody {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  return {
    email: typeof obj.email === 'string' ? obj.email.trim() : undefined,
    password: typeof obj.password === 'string' ? obj.password : undefined,
  };
}

/**
 * Rate-limited sign-up.
 * POST body only — never put email/password in URLs.
 */
export async function OPTIONS(request: NextRequest) {
  return corsPreflightResponse(request);
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const limited = await rateLimitDurable(
    `auth-signup:${ip}`,
    RATE_LIMITS.auth.limit,
    RATE_LIMITS.auth.windowMs
  );

  if (!limited.success) {
    const response = jsonNoStore(
      request,
      { error: 'Too many sign-up attempts. Please wait and try again.' },
      { status: 429 }
    );
    Object.entries(rateLimitHeaders(limited)).forEach(([k, v]) =>
      response.headers.set(k, v)
    );
    return response;
  }

  if (!isSupabaseConfigured()) {
    return jsonNoStore(request, { error: 'Authentication is not configured.' }, { status: 503 });
  }

  let body: AuthBody;
  try {
    body = parseBody(await request.json());
  } catch {
    return jsonNoStore(request, { error: 'Invalid request body.' }, { status: 400 });
  }

  if (!body.email || !body.password) {
    return jsonNoStore(
      request,
      { error: 'Email and password are required.' },
      { status: 400 }
    );
  }

  if (body.password.length < 6 || body.password.length > 128) {
    return jsonNoStore(
      request,
      { error: 'Password must be between 6 and 128 characters.' },
      { status: 400 }
    );
  }

  try {
    const supabase = createServerSupabase();
    const { data, error } = await supabase.auth.signUp({
      email: body.email,
      password: body.password,
    });

    if (error) {
      const response = jsonNoStore(
        request,
        { error: 'Could not create account. Please try again.' },
        { status: 400 }
      );
      Object.entries(rateLimitHeaders(limited)).forEach(([k, v]) =>
        response.headers.set(k, v)
      );
      return response;
    }

    const response = jsonNoStore(request, {
      user: data.user ? { id: data.user.id, email: data.user.email } : null,
      session: data.session
        ? {
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token,
            expires_at: data.session.expires_at,
          }
        : null,
      message: data.session
        ? null
        : 'Check your email to confirm your account before signing in.',
    });
    Object.entries(rateLimitHeaders(limited)).forEach(([k, v]) =>
      response.headers.set(k, v)
    );
    return response;
  } catch (err) {
    console.error('Sign-up failed:', err);
    return jsonNoStore(request, { error: 'Sign-up failed. Please try again.' }, { status: 500 });
  }
}
