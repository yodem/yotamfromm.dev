// P6: static pages learn whether view counts are switched on from the proxy's x-views header (like x-comments), so
// a site without a database never makes a failing /api/views request (no console 503s).
import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import proxy from "@/proxy";

afterEach(() => vi.unstubAllEnvs());

describe("proxy x-views", () => {
  it("is absent without a database and secret", () => {
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("AUTH_SECRET", "");
    vi.stubEnv("E2E_STUB", "");
    expect(proxy(new NextRequest("http://x.test/developer/")).headers.get("x-views")).toBeNull();
  });
  it("is 1 when view counts are on (the local stub counts)", () => {
    vi.stubEnv("E2E_STUB", "1");
    vi.stubEnv("VERCEL", "");
    expect(proxy(new NextRequest("http://x.test/developer/")).headers.get("x-views")).toBe("1");
  });
});
