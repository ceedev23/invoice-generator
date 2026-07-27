export type RateLimitResult = {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
};

type Bucket = { count: number; resetAt: number };

/** In-memory fallback (per-isolate). Prefer Supabase RPC in production for multi-instance scale. */
const memoryBuckets = new Map<string, Bucket>();

const MAX_MEMORY_KEYS = 10_000;

function pruneMemoryBuckets(now: number) {
  if (memoryBuckets.size < MAX_MEMORY_KEYS) return;
  for (const [key, bucket] of memoryBuckets) {
    if (bucket.resetAt <= now) memoryBuckets.delete(key);
  }
  if (memoryBuckets.size >= MAX_MEMORY_KEYS) {
    const first = memoryBuckets.keys().next().value;
    if (first) memoryBuckets.delete(first);
  }
}

/** Edge-safe sliding window (per serverless isolate). */
export function memoryRateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  pruneMemoryBuckets(now);
  const existing = memoryBuckets.get(key);

  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    memoryBuckets.set(key, { count: 1, resetAt });
    return { success: true, limit, remaining: limit - 1, reset: resetAt };
  }

  if (existing.count >= limit) {
    return { success: false, limit, remaining: 0, reset: existing.resetAt };
  }

  existing.count += 1;
  memoryBuckets.set(key, existing);
  return {
    success: true,
    limit,
    remaining: Math.max(0, limit - existing.count),
    reset: existing.resetAt,
  };
}

export function isSupabaseRateLimitConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

/** Presets tuned for auth vs general API traffic. */
export const RATE_LIMITS = {
  /** Global edge middleware — soft shield against floods */
  global: { limit: 120, windowMs: 60_000 },
  /** Auth sign-in / sign-up */
  auth: { limit: 8, windowMs: 60_000 },
  /** Generic API */
  api: { limit: 60, windowMs: 60_000 },
} as const;
