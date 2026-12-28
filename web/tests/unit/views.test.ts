import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// PGlite (WASM Postgres) cold-starts slowly when many test files load it in parallel.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

import { dayKey, ipKey, isBotUserAgent, visitorKey } from "../../src/lib/views/visitor";
import { viewsLabel } from "../../src/lib/views/label";
import { parseItemKeys, parseViewPost } from "../../src/lib/views/validate";

vi.mock("@/lib/items", () => ({
  getItem: (mode: string, slug: string) => (slug === "missing" ? undefined : { mode, slug, type: "post" }),
}));

const g = globalThis as unknown as { __viewStore?: unknown };
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

function post(body: unknown, { ip = "203.0.113.7", ua = UA, origin = "http://localhost", type = "application/json" } = {}) {
  const headers: Record<string, string> = { host: "localhost", "content-type": type, "x-forwarded-for": ip, "user-agent": ua };
  if (origin) headers.origin = origin;
  return new Request("http://localhost/api/views/", { method: "POST", headers, body: JSON.stringify(body) });
}

beforeEach(() => {
  vi.resetModules();
  delete g.__viewStore;
  vi.stubEnv("E2E_STUB", "1");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("DATABASE_URL", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("visitor identity", () => {
  it("is a hash of IP + UA with a daily salt: stable within a day, different the next day, never the raw IP", () => {
    const a = visitorKey("203.0.113.7", UA, "secret", "2026-10-23");
    expect(a).toBe(visitorKey("203.0.113.7", UA, "secret", "2026-10-23"));
    expect(a).not.toBe(visitorKey("203.0.113.7", UA, "secret", "2026-10-24"));
    expect(a).not.toBe(visitorKey("203.0.113.7", "other", "secret", "2026-10-23"));
    expect(a).not.toBe(visitorKey("203.0.113.7", UA, "other-secret", "2026-10-23"));
    expect(a).not.toContain("203.0.113.7");
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(ipKey("203.0.113.7", "secret", "2026-10-23")).not.toBe(a);
  });

  it("the day is the UTC calendar day", () => {
    expect(dayKey(new Date("2026-10-23T23:59:59Z"))).toBe("2026-10-23");
    expect(dayKey(new Date("2026-10-24T00:00:00Z"))).toBe("2026-10-24");
  });

  it("recognises bots, crawlers, headless browsers and an empty UA", () => {
    for (const ua of [
      "",
      "Googlebot/2.1 (+http://www.google.com/bot.html)",
      "Mozilla/5.0 (compatible; bingbot/2.0)",
      "Mozilla/5.0 HeadlessChrome/130.0",
      "curl/8.4.0",
      "python-requests/2.31",
      "facebookexternalhit/1.1",
      "Mozilla/5.0 (compatible; AhrefsBot/7.0)",
      "Slackbot-LinkExpanding 1.0",
      "Chrome-Lighthouse",
      "GPTBot/1.0",
    ])
      expect(isBotUserAgent(ua), ua).toBe(true);
    expect(isBotUserAgent(UA)).toBe(false);
    expect(isBotUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1")).toBe(false);
  });
});

describe("label", () => {
  it("reads as Hebrew", () => {
    expect(viewsLabel(1)).toBe("צפייה אחת");
    expect(viewsLabel(0)).toBe("0 צפיות");
    expect(viewsLabel(12)).toBe("12 צפיות");
    expect(viewsLabel(1234)).toBe("1,234 צפיות");
  });
});

describe("validation", () => {
  it("POST body: strict {mode, slug}", () => {
    expect(parseViewPost({ mode: "philosopher", slug: "a-b" })).toEqual({ ok: true, value: { mode: "philosopher", slug: "a-b" } });
    expect(parseViewPost({ mode: "philosopher", slug: "a-b", extra: 1 }).ok).toBe(false);
    expect(parseViewPost({ mode: "home", slug: "a" }).ok).toBe(false);
    expect(parseViewPost({ mode: "together", slug: "../x" }).ok).toBe(false);
    expect(parseViewPost("nope").ok).toBe(false);
  });

  it("GET keys: mode/slug pairs, invalid ones dropped, deduplicated, capped", () => {
    expect(parseItemKeys("philosopher/a,together/b,bad,home/x,philosopher/a")).toEqual([
      { mode: "philosopher", slug: "a" },
      { mode: "together", slug: "b" },
    ]);
    expect(parseItemKeys(null)).toEqual([]);
    const many = Array.from({ length: 80 }, (_, i) => `developer/p${i}`).join(",");
    expect(parseItemKeys(many)).toHaveLength(50);
  });
});

describe("store (PGlite)", () => {
  it("counts one view per visitor per item per day, and totals survive the pruning of old visitor rows", async () => {
    const { getViewStore } = await import("../../src/lib/views/store");
    const store = (await getViewStore())!;
    const rule = { max: 100, windowMs: 600_000 };
    const v = (visitor: string, day = "2026-10-23", slug = "s") => ({ mode: "philosopher" as const, slug, day, visitor, ip: `ip-${visitor}` });
    expect(await store.record(v("a"), rule)).toEqual({ counted: true, views: 1 });
    expect(await store.record(v("a"), rule)).toEqual({ counted: false, views: 1 });
    expect(await store.record(v("b"), rule)).toEqual({ counted: true, views: 2 });
    expect(await store.record(v("a", "2026-10-24"), rule)).toEqual({ counted: true, views: 3 });
    // concurrent duplicates still count once
    const res = await Promise.all(Array.from({ length: 5 }, () => store.record(v("c", "2026-10-24"), rule)));
    expect(res.filter((r) => r.counted)).toHaveLength(1);
    // a much later day prunes old visitor rows but not the totals
    expect(await store.record(v("z", "2026-11-30"), rule)).toEqual({ counted: true, views: 5 });
    const counts = await store.counts([{ mode: "philosopher", slug: "s" }, { mode: "together", slug: "none" }]);
    expect(counts.get("philosopher/s")).toBe(5);
    expect(counts.get("together/none")).toBeUndefined();
  });

  it("rate limits new views per IP key without failing", async () => {
    const { getViewStore } = await import("../../src/lib/views/store");
    const store = (await getViewStore())!;
    const rule = { max: 2, windowMs: 600_000 };
    const r = (slug: string) => store.record({ mode: "together", slug, day: "2026-10-23", visitor: `v-${slug}`, ip: "same-ip" }, rule);
    expect((await r("x1")).counted).toBe(true);
    expect((await r("x2")).counted).toBe(true);
    expect(await r("x3")).toEqual({ counted: false, views: 0 });
  });
});

describe("route /api/views", () => {
  it("POST counts once per visitor per day and GET returns the batch", async () => {
    const { GET, POST } = await import("../../src/app/api/views/route");
    const first = await POST(post({ mode: "philosopher", slug: "kohelet" }));
    expect(first.status).toBe(200);
    expect(await first.json()).toEqual({ counted: true, views: 1 });
    expect(await (await POST(post({ mode: "philosopher", slug: "kohelet" }))).json()).toEqual({ counted: false, views: 1 });
    expect(await (await POST(post({ mode: "philosopher", slug: "kohelet" }, { ip: "198.51.100.2" }))).json()).toEqual({ counted: true, views: 2 });
    const get = await GET(new Request("http://localhost/api/views/?items=philosopher/kohelet,together/none"));
    expect(get.status).toBe(200);
    expect(get.headers.get("cache-control")).toBe("no-store");
    expect(await get.json()).toEqual({ counts: { "philosopher/kohelet": 2, "together/none": 0 } });
  });

  it("ignores bots: answers like a reader, counts nothing", async () => {
    const { POST } = await import("../../src/app/api/views/route");
    const res = await POST(post({ mode: "together", slug: "b" }, { ua: "Googlebot/2.1" }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ counted: false, views: 0 });
  });

  it("refuses cross-origin, missing origin, non-JSON, unknown fields and unknown items", async () => {
    const { POST } = await import("../../src/app/api/views/route");
    expect((await POST(post({ mode: "together", slug: "b" }, { origin: "https://evil.example" }))).status).toBe(403);
    expect((await POST(post({ mode: "together", slug: "b" }, { origin: "" }))).status).toBe(403);
    expect((await POST(post({ mode: "together", slug: "b" }, { type: "text/plain" }))).status).toBe(415);
    expect((await POST(post({ mode: "together", slug: "b", n: 5 }))).status).toBe(400);
    expect((await POST(post({ mode: "together", slug: "missing" }))).status).toBe(404);
  });

  it("GET without valid keys is 400", async () => {
    const { GET } = await import("../../src/app/api/views/route");
    expect((await GET(new Request("http://localhost/api/views/?items=../../etc"))).status).toBe(400);
  });

  it("is not configured (503, nothing loaded) without the stub or a database", async () => {
    vi.stubEnv("E2E_STUB", "");
    vi.stubEnv("AUTH_SECRET", "");
    const { GET, POST } = await import("../../src/app/api/views/route");
    const res = await GET(new Request("http://localhost/api/views/?items=together/b"));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ configured: false });
    expect((await POST(post({ mode: "together", slug: "b" }))).status).toBe(503);
    expect(g.__viewStore).toBeUndefined();
  });
});
