const REDIS_REST_URL =
  process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const REDIS_REST_TOKEN =
  process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';

const inMemoryStore = new Map<string, { count: number; resetAt: number }>();

function checkInMemoryRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (inMemoryStore.size > 2000) {
    inMemoryStore.forEach((val, k) => {
      if (now > val.resetAt) inMemoryStore.delete(k);
    });
  }

  const record = inMemoryStore.get(key);
  if (!record || now > record.resetAt) {
    inMemoryStore.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (record.count >= limit) {
    return false;
  }

  record.count += 1;
  return true;
}

/**
 * Shared sliding-window rate limiter.
 * Uses Vercel KV / Upstash Redis REST when configured, with bounded in-memory fallback.
 */
export async function checkSharedRateLimit(
  namespace: string,
  identifier: string,
  limit: number,
  windowMs: number
): Promise<boolean> {
  const cleanId = identifier.trim() || 'anonymous';
  const key = `ratelimit:${namespace}:${cleanId}`;

  if (REDIS_REST_URL && REDIS_REST_TOKEN) {
    try {
      const windowSec = Math.max(1, Math.ceil(windowMs / 1000));
      const res = await fetch(`${REDIS_REST_URL.replace(/\/$/, '')}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${REDIS_REST_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          ['INCR', key],
          ['EXPIRE', key, windowSec, 'NX'],
        ]),
        cache: 'no-store',
      });

      if (res.ok) {
        const data = (await res.json()) as Array<{ result?: number }>;
        const count = Number(data?.[0]?.result ?? 0);
        if (Number.isFinite(count) && count > 0) {
          return count <= limit;
        }
      }
    } catch (err) {
      console.warn(`[rate-limit:${namespace}] Redis REST fallback to in-memory:`, err);
    }
  }

  return checkInMemoryRateLimit(key, limit, windowMs);
}
