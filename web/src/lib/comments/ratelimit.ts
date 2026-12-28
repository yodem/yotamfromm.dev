import { createHash } from "node:crypto";

export const RATE_LIMIT = { max: 3, windowMs: 10 * 60_000 } as const;

/** `timestamps` = ms times of this user's (or this IP's) recent comments. 3 per 10 minutes. */
export function checkRateLimit(
  timestamps: number[],
  now: number,
): { ok: true } | { ok: false; retryAfterSeconds: number } {
  const recent = timestamps.filter((t) => now - t < RATE_LIMIT.windowMs).sort((a, b) => a - b);
  if (recent.length < RATE_LIMIT.max) return { ok: true };
  // The slot frees when the oldest of the last `max` comments leaves the window.
  const blocking = recent[recent.length - RATE_LIMIT.max];
  return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((blocking + RATE_LIMIT.windowMs - now) / 1000)) };
}

/** Salted hash of the client IP, for rate limiting only. The address itself is never stored. */
export function hashIp(ip: string, salt: string): string {
  return createHash("sha256").update(`${salt}|${ip}`).digest("hex").slice(0, 32);
}
