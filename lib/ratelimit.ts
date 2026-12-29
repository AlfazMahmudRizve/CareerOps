import { createHash } from 'node:crypto';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

export type RateLimitTier = 'analyze' | 'tailor' | 'parse-pdf' | 'structure';

export type RateLimitResult = {
  allowed: boolean;
  retryAfterSec?: number;
  remaining?: number;
};

type TierConfig = {
  requests: number;
  windowSec: number;
};

const TIER_CONFIGS: Record<RateLimitTier, TierConfig> = {
  analyze: { requests: 10, windowSec: 60 },
  tailor: { requests: 4, windowSec: 60 },
  'parse-pdf': { requests: 10, windowSec: 60 },
  structure: { requests: 10, windowSec: 60 },
};

const DAILY_LLM_BUDGET_CAP = Math.max(
  10,
  Number(process.env.DAILY_LLM_BUDGET_CAP || '400') || 400,
);

function todayUtcKey(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Hash client IP with SHA-256 + daily UTC salt so no raw IP address is stored
 * in Upstash Redis or in-memory LRU rate-limit keys.
 */
export function hashRateLimitIdentity(ip: string, day = todayUtcKey()): string {
  const safeIp = ip?.trim() || 'unknown';
  const salt = process.env.RATELIMIT_SALT?.trim() || 'careerops-rl-daily';
  return createHash('sha256')
    .update(`${day}:${salt}:${safeIp}`)
    .digest('hex')
    .slice(0, 32);
}

// ---------------------------------------------------------------------------
// Distributed Upstash Redis client (active whenever free-tier env vars exist)
// ---------------------------------------------------------------------------
let redisClient: Redis | null = null;
const upstashLimiters = new Map<RateLimitTier, Ratelimit>();

function getRedis(): Redis | null {
  if (redisClient) return redisClient;
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;

  redisClient = new Redis({ url, token });
  return redisClient;
}

function getUpstashLimiter(tier: RateLimitTier): Ratelimit | null {
  const redis = getRedis();
  if (!redis) return null;

  let limiter = upstashLimiters.get(tier);
  if (!limiter) {
    const cfg = TIER_CONFIGS[tier];
    limiter = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(cfg.requests, `${cfg.windowSec} s`),
      prefix: `careerops:rl:${tier}`,
      analytics: false,
    });
    upstashLimiters.set(tier, limiter);
  }
  return limiter;
}

// ---------------------------------------------------------------------------
// Bounded LRU in-memory fallback (for local dev or when Upstash is unconfigured)
// ---------------------------------------------------------------------------
type Bucket = {
  tokens: number;
  lastRefill: number;
};

const MAX_INMEM_BUCKETS = 2_000;
const STALE_MS = 10 * 60 * 1000;
const inMemBuckets = new Map<string, Bucket>();

function sweepInMemBuckets(now: number): void {
  if (inMemBuckets.size < MAX_INMEM_BUCKETS) return;
  for (const [k, b] of inMemBuckets) {
    if (now - b.lastRefill > STALE_MS) {
      inMemBuckets.delete(k);
    }
    if (inMemBuckets.size < MAX_INMEM_BUCKETS * 0.75) break;
  }
  // Hard LRU cap if all buckets are fresh
  while (inMemBuckets.size >= MAX_INMEM_BUCKETS) {
    const oldestKey = inMemBuckets.keys().next().value;
    if (!oldestKey) break;
    inMemBuckets.delete(oldestKey);
  }
}

function checkInMemoryBucket(
  key: string,
  cap: number,
  windowSec: number,
): RateLimitResult {
  const now = Date.now();
  const refillPerSec = cap / windowSec;
  sweepInMemBuckets(now);

  let bucket = inMemBuckets.get(key);
  if (!bucket) {
    bucket = { tokens: cap, lastRefill: now };
  } else {
    // Refresh insertion order for LRU eviction
    inMemBuckets.delete(key);
    const deltaSec = (now - bucket.lastRefill) / 1000;
    if (deltaSec > 0) {
      bucket.tokens = Math.min(cap, bucket.tokens + deltaSec * refillPerSec);
      bucket.lastRefill = now;
    }
  }
  inMemBuckets.set(key, bucket);

  if (bucket.tokens >= 1) {
    bucket.tokens -= 1;
    return { allowed: true, remaining: Math.floor(bucket.tokens) };
  }

  const needed = 1 - bucket.tokens;
  const retryAfterSec = Math.max(1, Math.ceil(needed / refillPerSec));
  return { allowed: false, retryAfterSec, remaining: 0 };
}

/**
 * Synchronous in-memory limiter retained for unit tests and quick checks.
 */
export function checkRateLimit(
  ip: string,
  tier: RateLimitTier = 'analyze',
): RateLimitResult {
  const cfg = TIER_CONFIGS[tier];
  const hashedId = hashRateLimitIdentity(ip);
  return checkInMemoryBucket(`${tier}:${hashedId}`, cfg.requests, cfg.windowSec);
}

/**
 * Distributed rate limit check (Upstash Redis when configured, bounded LRU fallback otherwise).
 */
export async function enforceRateLimit(
  ip: string,
  tier: RateLimitTier,
): Promise<RateLimitResult> {
  const hashedId = hashRateLimitIdentity(ip);
  const limiter = getUpstashLimiter(tier);

  if (limiter) {
    try {
      const res = await limiter.limit(hashedId);
      if (res.success) {
        return { allowed: true, remaining: res.remaining };
      }
      const retryAfterSec = Math.max(1, Math.ceil((res.reset - Date.now()) / 1000));
      return { allowed: false, retryAfterSec, remaining: 0 };
    } catch (err) {
      console.warn(
        '[ratelimit] Upstash check failed, falling back to local LRU:',
        err instanceof Error ? err.message : 'unknown error',
      );
    }
  }

  return checkRateLimit(ip, tier);
}

// ---------------------------------------------------------------------------
// Global Daily LLM Circuit Breaker (protects $0 free-tier Groq/NIM quotas)
// ---------------------------------------------------------------------------
let inMemDailyKey = '';
let inMemDailyCount = 0;

/**
 * Atomically checks and increments the global daily LLM call counter.
 * Returns `{ allowed: false }` once `DAILY_LLM_BUDGET_CAP` is reached so routes
 * degrade gracefully to deterministic analysis instead of draining quotas.
 */
export async function consumeGlobalLlmBudget(): Promise<{
  allowed: boolean;
  used: number;
  cap: number;
}> {
  const day = todayUtcKey();
  const redis = getRedis();

  if (redis) {
    try {
      const key = `careerops:llm-budget:${day}`;
      const count = await redis.incr(key);
      if (count === 1) {
        await redis.expire(key, 60 * 60 * 26);
      }
      return {
        allowed: count <= DAILY_LLM_BUDGET_CAP,
        used: count,
        cap: DAILY_LLM_BUDGET_CAP,
      };
    } catch (err) {
      console.warn(
        '[ratelimit] Upstash budget check failed, using local counter:',
        err instanceof Error ? err.message : 'unknown error',
      );
    }
  }

  if (inMemDailyKey !== day) {
    inMemDailyKey = day;
    inMemDailyCount = 0;
  }
  inMemDailyCount += 1;
  return {
    allowed: inMemDailyCount <= DAILY_LLM_BUDGET_CAP,
    used: inMemDailyCount,
    cap: DAILY_LLM_BUDGET_CAP,
  };
}
