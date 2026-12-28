import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createPgliteClient } from "../../src/lib/comments/pglite";
import type { SqlClient } from "../../src/lib/comments/store";
import { commentActivity, newsletterGrowth, weekBuckets } from "../../src/lib/analytics/activity";
import { canonicalPath, isGa4Configured, liveGa4, ga4PropertyId, mapGa4ToItems, runPageViewsReport, runReportBody } from "../../src/lib/analytics/ga4";
import { buildAnalyticsReport, rankTop } from "../../src/lib/analytics/report";
import { buildWeeklySummary } from "../../src/lib/analytics/summary";
import { bumpDaily, viewsInRange } from "../../src/lib/analytics/views-daily";

const NOW = new Date("2026-10-24T12:00:00Z");
const TODAY = "2026-10-24";
const ITEMS = [
  { mode: "developer", type: "post", slug: "dev-a", title: "Dev A", publishedAt: "2026-10-01" },
  { mode: "developer", type: "project", slug: "dev-b", title: "Dev B", publishedAt: "2026-09-01" },
  { mode: "together", type: "post", slug: "tog-a", title: "Tog A", publishedAt: "2026-10-02" },
  { mode: "philosopher", type: "article", slug: "phil-a", title: "Phil A", publishedAt: "2026-10-03" },
] as const;
const items = ITEMS.map((i) => ({ ...i }));

let db: SqlClient;

beforeAll(async () => {
  db = await createPgliteClient();
  // Fixtures in the shape the newsletter and comment stores create (only the columns read here).
  await db.query(`CREATE TABLE subscribers (id SERIAL PRIMARY KEY, email TEXT, status TEXT, paused BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now(), confirmed_at TIMESTAMPTZ, unsubscribed_at TIMESTAMPTZ)`);
  await db.query(`INSERT INTO subscribers (email, status, paused, confirmed_at, unsubscribed_at) VALUES
    ('a@x', 'active', false, '2026-10-23T08:00:00Z', NULL),
    ('b@x', 'active', false, '2026-10-20T08:00:00Z', NULL),
    ('c@x', 'active', true,  '2026-10-12T08:00:00Z', NULL),
    ('d@x', 'unsubscribed', false, '2026-10-01T08:00:00Z', '2026-10-22T08:00:00Z'),
    ('e@x', 'pending', false, NULL, NULL)`);
  await db.query(`CREATE TABLE comments (id SERIAL PRIMARY KEY, mode TEXT, post_slug TEXT, status TEXT, created_at TIMESTAMPTZ)`);
  await db.query(`INSERT INTO comments (mode, post_slug, status, created_at) VALUES
    ('philosopher', 'phil-a', 'visible', '2026-10-24T09:00:00Z'),
    ('philosopher', 'phil-a', 'visible', '2026-10-21T09:00:00Z'),
    ('together', 'tog-a', 'visible', '2026-10-15T09:00:00Z'),
    ('philosopher', 'phil-a', 'removed', '2026-10-23T09:00:00Z'),
    ('developer', 'dev-a', 'visible', '2026-01-01T09:00:00Z')`);
  // Site views: dev-b leads the month, dev-a the week.
  for (let n = 0; n < 3; n++) await bumpDaily(db, { mode: "developer", slug: "dev-a", day: "2026-10-23" });
  for (let n = 0; n < 5; n++) await bumpDaily(db, { mode: "developer", slug: "dev-b", day: "2026-10-05" });
  await bumpDaily(db, { mode: "developer", slug: "dev-b", day: "2026-10-22" });
  await bumpDaily(db, { mode: "philosopher", slug: "phil-a", day: "2026-10-24" });
});

describe("site views rollup", () => {
  it("sums the days in range and reports the first day with data", async () => {
    const week = await viewsInRange(db, TODAY, 7);
    expect(week.since).toBe("2026-10-05");
    expect(Object.fromEntries(week.views)).toEqual({ "developer/dev-a": 3, "developer/dev-b": 1, "philosopher/phil-a": 1 });
    const month = await viewsInRange(db, TODAY, 30);
    expect(month.views.get("developer/dev-b")).toBe(6);
  });

  it("is empty, not an error, before the table exists", async () => {
    const fresh = await createPgliteClient();
    expect(await viewsInRange(fresh, TODAY, 7)).toEqual({ since: null, views: new Map() });
    expect(await newsletterGrowth(fresh, TODAY)).toBeNull();
    expect(await commentActivity(fresh, TODAY)).toBeNull();
  });
});

describe("newsletter and comments", () => {
  it("weekly buckets are rolling 7-day windows, newest first", () => {
    expect(weekBuckets(TODAY, 2)).toEqual([
      { start: "2026-10-18", end: "2026-10-24" },
      { start: "2026-10-11", end: "2026-10-17" },
    ]);
  });

  it("counts confirmations and unsubscribes per week, and active (not paused) subscribers", async () => {
    const g = await newsletterGrowth(db, TODAY);
    expect(g?.active).toBe(2);
    expect(g?.weeks[0]).toMatchObject({ confirmed: 2, unsubscribed: 1 });
    expect(g?.weeks[1]).toMatchObject({ confirmed: 1, unsubscribed: 0 });
    expect(g?.weeks[3]).toMatchObject({ confirmed: 1 });
  });

  it("counts visible comments per mode and hidden ones, and the most discussed items", async () => {
    const c = await commentActivity(db, TODAY);
    expect(c?.weeks[0]).toMatchObject({ visible: { developer: 0, together: 0, philosopher: 2 }, hidden: 1 });
    expect(c?.weeks[1].visible.together).toBe(1);
    expect(c?.mostDiscussed).toEqual([
      { mode: "philosopher", slug: "phil-a", count: 2 },
      { mode: "together", slug: "tog-a", count: 1 },
    ]);
  });
});

describe("GA4 (fixtures, no network)", () => {
  it("is configured only with a numeric property id and a credentials path", () => {
    expect(isGa4Configured({ GA4_PROPERTY_ID: "123", GOOGLE_APPLICATION_CREDENTIALS: "/k.json" } as unknown as NodeJS.ProcessEnv)).toBe(true);
    expect(isGa4Configured({ GA4_PROPERTY_ID: "123" } as unknown as NodeJS.ProcessEnv)).toBe(false);
    expect(isGa4Configured({ GA4_PROPERTY_ID: "123", GA4_SA_KEY_B64: "eyJ9" } as unknown as NodeJS.ProcessEnv)).toBe(true);
    expect(isGa4Configured({ GA4_PROPERTY_ID: "123", GA4_SA_KEY_B64: "  " } as unknown as NodeJS.ProcessEnv)).toBe(false);
    expect(ga4PropertyId({ GA4_PROPERTY_ID: "12/../x" } as unknown as NodeJS.ProcessEnv)).toBeNull();
  });

  it("a bad key makes GA4 error, not crash", async () => {
    vi.stubEnv("GA4_PROPERTY_ID", "123");
    vi.stubEnv("GA4_SA_KEY_B64", Buffer.from("{").toString("base64"));
    vi.stubEnv("GOOGLE_APPLICATION_CREDENTIALS", "");
    const ga4 = liveGa4(items);
    expect(ga4).not.toBeNull();
    const report = await buildAnalyticsReport({ db: null, ga4, items, now: NOW });
    expect(report.sources.ga4).toBe("error");
    vi.unstubAllEnvs();
  });

  it("calls runReport with the bearer token and maps paths to published items", async () => {
    let seen: { url: string; init: RequestInit } | null = null;
    const fetchFn = (async (url: string, init: RequestInit) => {
      seen = { url, init };
      return Response.json({
        rows: [
          { dimensionValues: [{ value: "/developer/blog/dev-a" }], metricValues: [{ value: "10" }] },
          { dimensionValues: [{ value: "/developer/blog/dev-a/?utm_source=x" }], metricValues: [{ value: "2" }] },
          { dimensionValues: [{ value: "/philosopher/articles/phil-a/" }], metricValues: [{ value: "7" }] },
          { dimensionValues: [{ value: "/admin/" }], metricValues: [{ value: "99" }] },
        ],
      });
    }) as unknown as typeof fetch;
    const rows = await runPageViewsReport({ propertyId: "123", range: "week", token: "tok", fetchFn });
    expect(seen!.url).toBe("https://analyticsdata.googleapis.com/v1beta/properties/123:runReport");
    expect((seen!.init.headers as Record<string, string>).authorization).toBe("Bearer tok");
    expect(JSON.parse(String(seen!.init.body)).dateRanges).toEqual([{ startDate: "7daysAgo", endDate: "today" }]);
    expect(Object.fromEntries(mapGa4ToItems(rows, items))).toEqual({ "developer/dev-a": 12, "philosopher/phil-a": 7 });
    expect(canonicalPath("/a/b?x=1#y")).toBe("/a/b/");
    expect(runReportBody("month").dateRanges[0].startDate).toBe("30daysAgo");
  });

  it("throws on a non-OK answer (the report then marks GA4 as error)", async () => {
    const fetchFn = (async () => new Response("no", { status: 403 })) as unknown as typeof fetch;
    await expect(runPageViewsReport({ propertyId: "1", range: "week", token: "t", fetchFn })).rejects.toThrow("403");
  });
});

describe("report and weekly summary", () => {
  it("ranks the top items per mode by site views, then GA4", () => {
    const top = rankTop(items, new Map([["developer/dev-a", 1]]), new Map([["developer/dev-b", 50], ["developer/dev-a", 3]]));
    expect(top.developer.map((t) => t.slug)).toEqual(["dev-a", "dev-b"]);
    expect(top.together).toEqual([]);
  });

  it("builds a live report from the database and GA4", async () => {
    const report = await buildAnalyticsReport({ db, ga4: async () => new Map([["together/tog-a", 4]]), items, now: NOW });
    expect(report.stub).toBe(false);
    expect(report.sources).toEqual({ siteViews: "live", ga4: "live", newsletter: "live", comments: "live" });
    expect(report.top.week.developer.map((t) => [t.slug, t.siteViews])).toEqual([["dev-a", 3], ["dev-b", 1]]);
    expect(report.top.month.developer[0]).toMatchObject({ slug: "dev-b", siteViews: 6, ga4Views: 0 });
    expect(report.top.week.together[0]).toMatchObject({ slug: "tog-a", ga4Views: 4 });
    expect(report.comments.mostDiscussed[0]).toMatchObject({ title: "Phil A", count: 2 });
    expect(report.siteViewsSince).toBe("2026-10-05");
  });

  it("a failing GA4 marks only GA4 as error", async () => {
    const report = await buildAnalyticsReport({ db, ga4: async () => Promise.reject(new Error("x")), items, now: NOW });
    expect(report.sources.ga4).toBe("error");
    expect(report.sources.siteViews).toBe("live");
    expect(report.top.week.developer[0].ga4Views).toBeNull();
  });

  it("with no database and no GA4 everything is the labelled stub", async () => {
    const report = await buildAnalyticsReport({ db: null, ga4: null, items, now: NOW });
    expect(report.stub).toBe(true);
    expect(Object.values(report.sources)).toEqual(["stub", "stub", "stub", "stub"]);
    const summary = buildWeeklySummary(report);
    expect(summary.stub).toBe(true);
    expect(summary.caveats).toContain("ga4: stub fixture, not real data");
  });

  it("the weekly summary is small, versioned JSON with no reader data", async () => {
    const report = await buildAnalyticsReport({ db, ga4: null, items, now: NOW });
    const s = buildWeeklySummary(report);
    expect(s).toMatchObject({ kind: "yotam-site.analytics.weekly", version: 1, stub: false, window: { days: 7, end: TODAY } });
    expect(s.caveats).toEqual(["ga4: not configured", "siteViews: daily counts start 2026-10-05"]);
    expect(s.topByMode.developer[0]).toEqual({ slug: "dev-a", title: "Dev A", path: "/developer/blog/dev-a/", siteViews: 3, ga4Views: null });
    expect(s.newsletter).toEqual({ active: 2, confirmed: 2, unsubscribed: 1 });
    const text = JSON.stringify(s);
    expect(text).not.toMatch(/@x|email|ip/);
    expect(JSON.parse(text)).toEqual(s);
  });
});
