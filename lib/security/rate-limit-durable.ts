import {
  isSupabaseServiceConfigured,
  createServiceSupabase,
} from '@/lib/supabase/server';
import { memoryRateLimit, type RateLimitResult } from '@/lib/security/rate-limit';

type RpcResult = {
  success?: boolean;
  limit?: number;
  remaining?: number;
  reset?: number;
};

/**
 * Durable rate limit for Node.js API routes.
 * Uses Supabase (Postgres) when the service role is configured; otherwise in-memory.
 */
export async function rateLimitDurable(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const windowSec = Math.max(1, Math.ceil(windowMs / 1000));

  if (!isSupabaseServiceConfigured()) {
    return memoryRateLimit(key, limit, windowMs);
  }

  try {
    const supabase = createServiceSupabase();
    const { data, error } = await supabase.rpc('check_rate_limit', {
      p_key: key,
      p_limit: limit,
      p_window_seconds: windowSec,
    });

    if (error) {
      console.error('Supabase rate limit RPC failed:', error.message);
      return memoryRateLimit(key, limit, windowMs);
    }

    const result = (data ?? {}) as RpcResult;
    return {
      success: Boolean(result.success),
      limit: typeof result.limit === 'number' ? result.limit : limit,
      remaining: typeof result.remaining === 'number' ? result.remaining : 0,
      reset:
        typeof result.reset === 'number' ? result.reset : Date.now() + windowMs,
    };
  } catch (err) {
    console.error('Supabase rate limit error:', err);
    return memoryRateLimit(key, limit, windowMs);
  }
}
