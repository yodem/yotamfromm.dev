import { describe, expect, it } from "vitest";
import { checkRateLimit, RATE_LIMIT, hashIp } from "@/lib/comments/ratelimit";

const MIN = 60_000;
describe("checkRateLimit (3 per 10 minutes)", () => {
  const now = 1_000_000_000;
  it("allows the first three", () => {
    expect(checkRateLimit([], now).ok).toBe(true);
    expect(checkRateLimit([now - MIN, now - 2 * MIN], now).ok).toBe(true);
  });
  it("rejects the 4th within 10 minutes and says when to retry", () => {
    const r = checkRateLimit([now - 9 * MIN, now - 5 * MIN, now - MIN], now);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.retryAfterSeconds).toBe(60);
  });
  it("allows again once the oldest is older than 10 minutes", () => {
    expect(checkRateLimit([now - 11 * MIN, now - 5 * MIN, now - MIN], now).ok).toBe(true);
  });
  it("exposes the constants", () => {
    expect(RATE_LIMIT).toEqual({ max: 3, windowMs: 10 * MIN });
  });
});

describe("hashIp", () => {
  it("is stable, salted and does not contain the address", () => {
    const a = hashIp("203.0.113.9", "salt1");
    expect(a).toBe(hashIp("203.0.113.9", "salt1"));
    expect(a).not.toBe(hashIp("203.0.113.9", "salt2"));
    expect(a).not.toContain("203");
    expect(a).toMatch(/^[0-9a-f]{32}$/);
  });
});
