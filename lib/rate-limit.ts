type Bucket = { timestamps: number[] };

const buckets = new Map<string, Bucket>();
let lastPrune = Date.now();

function prune(now: number, windowMs: number) {
  for (const [key, bucket] of buckets) {
    bucket.timestamps = bucket.timestamps.filter((time) => now - time < windowMs);
    if (bucket.timestamps.length === 0) buckets.delete(key);
  }
  lastPrune = now;
}

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { allowed: boolean; remaining: number; retryAfterS: number } {
  const now = Date.now();
  if (buckets.size > 5000 || now - lastPrune > 60_000) prune(now, windowMs);

  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((time) => now - time < windowMs);

  if (bucket.timestamps.length >= limit) {
    const oldest = bucket.timestamps[0];
    buckets.set(key, bucket);
    return {
      allowed: false,
      remaining: 0,
      retryAfterS: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)),
    };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);
  return { allowed: true, remaining: limit - bucket.timestamps.length, retryAfterS: 0 };
}
