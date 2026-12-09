type RateLimitRule = {
  limit: number;
  windowMs: number;
};

type Bucket = {
  count: number;
  resetAt: number;
};

const buckets = new Map<string, Bucket>();

export class RateLimitError extends Error {
  constructor(public readonly resetAt: number) {
    super("Rate limit exceeded");
  }
}

const MAX_BUCKETS_BEFORE_PRUNE = 500;

function pruneExpiredBuckets(now: number): void {
  if (buckets.size <= MAX_BUCKETS_BEFORE_PRUNE) return;
  for (const [k, b] of buckets.entries()) {
    if (b.resetAt <= now) {
      buckets.delete(k);
    }
  }
}

export function checkRateLimit(userId: string, action: string, rule: RateLimitRule): void {
  const now = Date.now();
  pruneExpiredBuckets(now);
  const key = `${userId}:${action}`;
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + rule.windowMs });
    return;
  }
  if (bucket.count >= rule.limit) {
    throw new RateLimitError(bucket.resetAt);
  }
  bucket.count += 1;
}

export const FOOD_ESTIMATE_RATE_LIMIT: RateLimitRule = {
  limit: 20,
  windowMs: 24 * 60 * 60 * 1000,
};
