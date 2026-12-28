import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Item } from "../../src/lib/schema";

const KEY = "sentinelindexnowkey123";
const TOKEN = "sentinel-google-token-xyz";
const SECRET = "cron-test-secret";

const published: Item[] = [];
let routes: string[] | null = null;
vi.mock("@/lib/items", () => ({ getPublished: () => published }));
vi.mock("@/lib/routes", async (orig) => ({
  ...(await orig<typeof import("../../src/lib/routes")>()),
  publicRoutes: () => routes ?? ["/", "/developer/blog/new-post/", "/developer/blog/old-post/"],
}));
const token = vi.fn(async () => TOKEN);
vi.mock("@/lib/analytics/ga4-token", () => ({ googleAccessToken: () => token() }));
const mail = vi.fn(async (_m: { subject: string; text: string; html?: string }) => true);
vi.mock("@/lib/notify", () => ({ sendMail: (m: { subject: string; text: string; html?: string }) => mail(m) }));

let forceUninspected: string[] | null = null;
vi.mock("@/lib/seo/gsc", async (orig) => {
  const real = await orig<typeof import("../../src/lib/seo/gsc")>();
  return {
    ...real,
    inspectUrls: async (urls: string[], ...rest: [string, string]) => {
      if (!forceUninspected) return real.inspectUrls(urls, ...rest);
      const n = forceUninspected.length;
      const out = await real.inspectUrls(urls.slice(0, urls.length - n), ...rest);
      return { ...out, uninspected: urls.slice(urls.length - n) };
    },
  };
});

const item = (slug: string, publishedAt: string, updatedAt?: string): Item => ({
  mode: "developer", type: "post", title: slug, summary: "", category: "c", tags: [], lang: "he",
  status: "published", publishedAt, ...(updatedAt ? { updatedAt } : {}), comments: true, sample: true, slug, body: "",
});

interface Net {
  indexnowStatus: number;
  inspect: (url: string) => Response;
  calls: { url: string; body: string }[];
}
const pass = () => Response.json({ inspectionResult: { indexStatusResult: { verdict: "PASS", coverageState: "Submitted and indexed" } } });
const fail = () => Response.json({ inspectionResult: { indexStatusResult: { verdict: "NEUTRAL", coverageState: "Discovered - not indexed" } } });
let net: Net;

beforeEach(() => {
  vi.resetModules();
  published.length = 0;
  published.push(item("old-post", "2020-01-01"), item("new-post", new Date().toISOString().slice(0, 10)));
  vi.stubEnv("CRON_SECRET", SECRET);
  vi.stubEnv("SITE_URL", "https://example.test");
  vi.stubEnv("GSC_SITE_URL", "sc-domain:example.test");
  vi.stubEnv("INDEXNOW_KEY", KEY);
  forceUninspected = null;
  routes = null;
  token.mockReset().mockResolvedValue(TOKEN);
  mail.mockReset().mockResolvedValue(true);
  net = { indexnowStatus: 200, inspect: () => pass(), calls: [] };
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    const body = String(init?.body ?? "");
    net.calls.push({ url, body });
    if (url.includes("indexnow")) return new Response("secret-body", { status: net.indexnowStatus });
    return net.inspect((JSON.parse(body) as { inspectionUrl: string }).inspectionUrl);
  }));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const call = (auth?: string) =>
  new Request("http://localhost/api/cron/indexing/", { headers: auth ? { authorization: auth } : {} });
const run = async (auth: string | null = `Bearer ${SECRET}`) => {
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  const { GET } = await import("../../src/app/api/cron/indexing/route");
  const res = await GET(call(auth ?? undefined));
  const text = await res.text();
  return { res, text, logs: log.mock.calls.map((c) => String(c[0])) };
};

describe("GET /api/cron/indexing", () => {
  it("refuses without the right bearer", async () => {
    expect((await run(null)).res.status).toBe(401);
    expect((await run("Bearer wrong")).res.status).toBe(401);
  });

  it.each([
    ["CRON_SECRET", ""],
    ["SITE_URL", ""],
    ["SITE_URL", "http://example.test"],
    ["GSC_SITE_URL", ""],
  ])("503 when %s is %j", async (name, value) => {
    vi.stubEnv(name, value);
    expect((await run()).res.status).toBe(503);
    expect(mail).not.toHaveBeenCalled();
  });

  it("503 when the Google token fails", async () => {
    token.mockRejectedValue(new Error("nope"));
    expect((await run()).res.status).toBe(503);
  });

  it("all indexed: 200, no mail, summary counts only", async () => {
    const { res, text } = await run();
    expect(res.status).toBe(200);
    expect(JSON.parse(text)).toEqual({ inspected: 3, notIndexed: 0, errors: 0, uninspected: 0, indexnow: 200, notIndexedUrls: [] });
    expect(mail).not.toHaveBeenCalled();
  });

  it("pings IndexNow only for recently changed items", async () => {
    await run();
    const ping = net.calls.find((c) => c.url.includes("indexnow"))!;
    const { urlList } = JSON.parse(ping.body) as { urlList: string[] };
    expect(urlList).toEqual(["https://example.test/developer/blog/new-post/"]);
  });

  it("skips IndexNow without a key and still inspects", async () => {
    vi.stubEnv("INDEXNOW_KEY", "");
    const { res, text } = await run();
    expect(res.status).toBe(200);
    expect(JSON.parse(text)).toMatchObject({ indexnow: "skipped", inspected: 3 });
    expect(net.calls.some((c) => c.url.includes("indexnow"))).toBe(false);
  });

  it("IndexNow 429 still inspects", async () => {
    net.indexnowStatus = 429;
    const { res, text } = await run();
    expect(res.status).toBe(200);
    expect(JSON.parse(text)).toMatchObject({ indexnow: 429, inspected: 3 });
  });

  it("a long-live page that is not indexed is listed by URL, sends no mail", async () => {
    net.inspect = (u) => (u.endsWith("/old-post/") ? fail() : pass());
    const { res, text } = await run();
    expect(res.status).toBe(200);
    expect(JSON.parse(text)).toMatchObject({ notIndexed: 1, notIndexedUrls: ["https://example.test/developer/blog/old-post/"] });
    expect(mail).not.toHaveBeenCalled();
  });

  it("an old page edited today is still reported: grace counts from publishedAt", async () => {
    published.length = 0;
    published.push(item("old-post", "2020-01-01", new Date().toISOString().slice(0, 10)), item("new-post", new Date().toISOString().slice(0, 10)));
    net.inspect = (u) => (u.endsWith("/old-post/") ? fail() : pass());
    const { text } = await run();
    expect(JSON.parse(text)).toMatchObject({ notIndexed: 1 });
    expect(mail).not.toHaveBeenCalled();
  });

  it("inspects each URL once and never the bare origin", async () => {
    const seen: string[] = [];
    net.inspect = (u) => (seen.push(u), pass());
    await run();
    expect(seen).toContain("https://example.test/");
    expect(seen).not.toContain("https://example.test");
    expect(new Set(seen).size).toBe(seen.length);
  });

  it("a page live under two days is not reported", async () => {
    net.inspect = (u) => (u.endsWith("/new-post/") ? fail() : pass());
    const { text } = await run();
    expect(JSON.parse(text)).toMatchObject({ notIndexed: 0, notIndexedUrls: [] });
    expect(mail).not.toHaveBeenCalled();
  });

  it("errors on more than half of the URLs give 502 and still no mail", async () => {
    net.inspect = (u) => (u.endsWith("/") && !u.includes("blog") ? pass() : new Response("x", { status: 500 }));
    const { res, text } = await run();
    expect(res.status).toBe(502);
    expect(JSON.parse(text)).toMatchObject({ errors: 2, notIndexed: 0 });
    expect(mail).not.toHaveBeenCalled();
  });

  it("the key and the token appear in no response or log line", async () => {
    net.inspect = (u) => (u.endsWith("/old-post/") ? fail() : pass());
    const { text, logs } = await run();
    expect(logs.some((l) => l.startsWith("indexing-cron:"))).toBe(true);
    for (const s of [KEY, TOKEN, SECRET]) {
      expect(text).not.toContain(s);
      expect(logs.join("\n")).not.toContain(s);
    }
  });

  it("notIndexedUrls is capped at 100 while notIndexed keeps the true count", async () => {
    const many = Array.from({ length: 150 }, (_, i) => `/developer/blog/p${i}/`);
    published.length = 0;
    for (let i = 0; i < 150; i++) published.push(item(`p${i}`, "2020-01-01"));
    routes = many;
    net.inspect = () => fail();
    const { res, text } = await run();
    const body = JSON.parse(text) as { notIndexed: number; notIndexedUrls: string[] };
    expect(res.status).toBe(200);
    expect(body.notIndexed).toBe(150);
    expect(body.notIndexedUrls).toHaveLength(100);
    expect(body.notIndexedUrls[0]).toBe("https://example.test/developer/blog/p0/");
    expect(mail).not.toHaveBeenCalled();
  });

  it("uninspected pages above 10% of the list answer 200 and send no mail", async () => {
    forceUninspected = ["x"]; // 1 of 3 URLs never reached; the other 2 inspect fine and are indexed
    const { res, text } = await run();
    expect(res.status).toBe(200);
    expect(JSON.parse(text)).toMatchObject({ inspected: 2, notIndexed: 0, errors: 0, uninspected: 1 });
    expect(mail).not.toHaveBeenCalled();
  });
});
