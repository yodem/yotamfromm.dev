import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { changedSince, pingIndexNow } from "@/lib/seo/indexnow";
import { GET } from "@/app/indexnow-key/route";
import proxy from "@/proxy";

const KEY = "abcdef1234567890";
afterEach(() => vi.unstubAllEnvs());

describe("changedSince", () => {
  const now = new Date("2026-11-24T06:00:00Z");
  const it_ = (publishedAt: string, updatedAt?: string) => ({ publishedAt, updatedAt });
  it("keeps the two-day boundary and drops older items", () => {
    const items = [it_("2026-11-24"), it_("2026-11-22"), it_("2026-11-21"), it_("2026-01-01", "2026-11-23"), it_("2026-01-01")];
    expect(changedSince(items, now)).toEqual([items[0], items[1], items[3]]);
  });
  it("uses publishedAt when updatedAt is older", () => {
    expect(changedSince([it_("2026-11-23", "2026-01-01")], now)).toHaveLength(1);
  });
});

describe("pingIndexNow", () => {
  it("posts one bulk body with host, key, keyLocation and urlList and returns only the status", async () => {
    const f = vi.fn(async () => new Response("secret body", { status: 202 }));
    const r = await pingIndexNow(["https://a.dev/x/"], KEY, "https://a.dev/", f as unknown as typeof fetch);
    expect(r).toEqual({ status: 202 });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.indexnow.org/indexnow");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual({
      host: "a.dev",
      key: KEY,
      keyLocation: `https://a.dev/${KEY}.txt`,
      urlList: ["https://a.dev/x/"],
    });
  });
  it("returns 429 and 5xx as they are, once", async () => {
    const f = vi.fn(async () => new Response("", { status: 429 }));
    expect(await pingIndexNow(["u"], KEY, "https://a.dev", f as unknown as typeof fetch)).toEqual({ status: 429 });
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("answers 0 on a network failure without the error text", async () => {
    const f = vi.fn(async () => {
      throw new Error(`boom ${KEY}`);
    });
    expect(await pingIndexNow(["u"], KEY, "https://a.dev", f as unknown as typeof fetch)).toEqual({ status: 0 });
  });
});

describe("key route", () => {
  it("serves the key as text/plain", async () => {
    vi.stubEnv("INDEXNOW_KEY", KEY);
    const res = GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/plain");
    expect(await res.text()).toBe(KEY);
  });
  it("404s when unset or malformed", () => {
    vi.stubEnv("INDEXNOW_KEY", "");
    expect(GET().status).toBe(404);
    vi.stubEnv("INDEXNOW_KEY", "short");
    expect(GET().status).toBe(404);
    vi.stubEnv("INDEXNOW_KEY", "bad key with spaces!");
    expect(GET().status).toBe(404);
  });
});

describe("proxy mapping", () => {
  const rewrite = (path: string) => proxy(new NextRequest(`https://yotamfromm.dev${path}`)).headers.get("x-middleware-rewrite");
  it("maps exactly /<key>.txt to the key route", () => {
    vi.stubEnv("INDEXNOW_KEY", KEY);
    expect(rewrite(`/${KEY}.txt`)).toBe("https://yotamfromm.dev/indexnow-key/");
  });
  it("sends another .txt path to the twin", () => {
    vi.stubEnv("INDEXNOW_KEY", KEY);
    expect(rewrite("/developer/blog/x.txt")).toContain("/api/md/developer/blog/x/?as=txt");
  });
  it("does not map anything when the key is unset", () => {
    vi.stubEnv("INDEXNOW_KEY", "");
    expect(rewrite(`/${KEY}.txt`)).toContain("/api/md/");
  });
});
