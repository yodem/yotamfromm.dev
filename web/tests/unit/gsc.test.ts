import { describe, expect, it, vi } from "vitest";
import { GSC_READONLY_SCOPE, inspectUrls, type Inspection } from "@/lib/seo/gsc";
import { splitReport } from "@/lib/seo/index-report";

const TOKEN = "SENTINEL-TOKEN-xyz";
const SITE = "sc-domain:yotamfromm.dev";
const ok = (verdict: string, coverageState = "Submitted and indexed") =>
  new Response(JSON.stringify({ inspectionResult: { indexStatusResult: { verdict, coverageState, lastCrawlTime: "2026-11-20T00:00:00Z" } } }));

describe("scope", () => {
  it("is the read-only one", () => expect(GSC_READONLY_SCOPE).toMatch(/webmasters\.readonly$/));
});

describe("inspectUrls", () => {
  it("sends the token in the header only and maps the verdict", async () => {
    const f = vi.fn(async () => ok("PASS"));
    const out = await inspectUrls(["https://a.dev/x/"], TOKEN, SITE, { fetch: f as unknown as typeof fetch });
    const [, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>).authorization).toBe(`Bearer ${TOKEN}`);
    expect(JSON.parse(init.body as string)).toEqual({ inspectionUrl: "https://a.dev/x/", siteUrl: SITE });
    expect(out.results[0]).toEqual({ url: "https://a.dev/x/", verdict: "PASS", coverageState: "Submitted and indexed", lastCrawlTime: "2026-11-20T00:00:00Z" });
    expect(JSON.stringify(out)).not.toContain(TOKEN);
  });

  it("returns fixed error codes, never error text", async () => {
    const seq = [
      () => new Response(`bad ${TOKEN}`, { status: 429 }),
      () => {
        throw new Error(`net ${TOKEN}`);
      },
      () => new Response("not json"),
      () => new Response(JSON.stringify({})),
    ];
    let i = 0;
    const f = vi.fn(async () => seq[i++]());
    const out = await inspectUrls(["a", "b", "c", "d"], TOKEN, SITE, { concurrency: 1, fetch: f as unknown as typeof fetch });
    expect(out.results).toEqual([
      { url: "a", error: "http_429" },
      { url: "b", error: "network" },
      { url: "c", error: "bad_response" },
      { url: "d", error: "bad_response" },
    ]);
    expect(JSON.stringify(out)).not.toContain(TOKEN);
  });

  it("stops at the budget with a slow mock and lists the rest as uninspected", async () => {
    const f = vi.fn(async () => {
      await new Promise((r) => setTimeout(r, 30));
      return ok("PASS");
    });
    const urls = Array.from({ length: 20 }, (_, n) => `u${n}`);
    const out = await inspectUrls(urls, TOKEN, SITE, { concurrency: 2, budgetMs: 100, fetch: f as unknown as typeof fetch });
    expect(out.results.length).toBeGreaterThan(0);
    expect(out.results.length).toBeLessThan(20);
    expect(out.uninspected.length + out.results.length).toBe(20);
    expect(out.uninspected[0]).toBe(`u${out.results.length}`);
  });
});

describe("splitReport", () => {
  const now = new Date("2026-11-24T06:00:00Z");
  const page = (url: string, verdict: string): Inspection => ({ url, verdict, coverageState: "Discovered", lastCrawlTime: null });
  it("applies the 2-day grace and keeps errors out of notIndexed", () => {
    const r = splitReport(
      {
        results: [page("old", "NEUTRAL"), page("fresh", "NEUTRAL"), page("edge", "FAIL"), page("static", "NEUTRAL"), page("good", "PASS"), { url: "broken", error: "http_500" }],
        uninspected: ["late"],
      },
      { old: "2026-11-01", fresh: "2026-11-23", edge: "2026-11-22" },
      now,
    );
    expect(r.notIndexed.map((p) => p.url)).toEqual(["old", "edge", "static"]);
    expect(r.errors).toEqual(["broken"]);
    expect(r.uninspected).toEqual(["late"]);
  });
});
