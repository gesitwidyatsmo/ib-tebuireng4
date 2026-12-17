interface BucketEntry {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, BucketEntry>();

const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS_PER_ACCOUNT = 10;
const MAX_ATTEMPTS_PER_IP = 30;

function cleanupExpired(now: number) {
  if (buckets.size < 500) return;
  for (const [key, entry] of buckets.entries()) {
    if (entry.resetAt <= now) buckets.delete(key);
  }
}

export function getClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

export function checkLoginRateLimit(ip: string, identifier: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  cleanupExpired(now);

  const ipKey = `ip:${ip}`;
  const acctKey = `acct:${ip}:${identifier.toLowerCase()}`;

  for (const [key, limit] of [
    [ipKey, MAX_ATTEMPTS_PER_IP],
    [acctKey, MAX_ATTEMPTS_PER_ACCOUNT],
  ] as const) {
    const entry = buckets.get(key);
    if (entry && entry.resetAt > now && entry.count >= limit) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
      };
    }
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordFailedLogin(ip: string, identifier: string) {
  const now = Date.now();
  for (const key of [`ip:${ip}`, `acct:${ip}:${identifier.toLowerCase()}`]) {
    const existing = buckets.get(key);
    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    } else {
      existing.count += 1;
    }
  }
}

export function clearFailedLogin(ip: string, identifier: string) {
  buckets.delete(`acct:${ip}:${identifier.toLowerCase()}`);
}
