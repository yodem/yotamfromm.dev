import { describe, expect, it } from "vitest";
import { makeCsrfToken, verifyCsrfToken, sameOrigin } from "@/lib/csrf";

describe("csrf token", () => {
  it("verifies for the same user and secret", () => {
    const t = makeCsrfToken("secret", "user:1");
    expect(verifyCsrfToken("secret", "user:1", t)).toBe(true);
  });
  it("rejects another user, another secret, a missing or malformed token", () => {
    const t = makeCsrfToken("secret", "user:1");
    expect(verifyCsrfToken("secret", "user:2", t)).toBe(false);
    expect(verifyCsrfToken("other", "user:1", t)).toBe(false);
    expect(verifyCsrfToken("secret", "user:1", null)).toBe(false);
    expect(verifyCsrfToken("secret", "user:1", "")).toBe(false);
    expect(verifyCsrfToken("secret", "user:1", t + "00")).toBe(false);
  });
});

describe("sameOrigin", () => {
  it("accepts a matching Origin and a missing one", () => {
    expect(sameOrigin("http://127.0.0.1:3000", "127.0.0.1:3000")).toBe(true);
    expect(sameOrigin(null, "x.example")).toBe(true);
  });
  it("rejects a foreign or malformed Origin", () => {
    expect(sameOrigin("https://evil.example", "x.example")).toBe(false);
    expect(sameOrigin("not a url", "x.example")).toBe(false);
  });
});
