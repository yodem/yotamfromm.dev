// The analytics report (E4): one JSON object behind the admin "אנליטיקה" screen and the weekly summary.
//
// Sources, each independent (one failing never hides the others):
//   site views   item_view_daily (views-daily.ts), live when DATABASE_URL is set
//   GA4          the Data API, live when GA4_PROPERTY_ID and GA4_SA_KEY_B64 (or GOOGLE_APPLICATION_CREDENTIALS) are set
//   newsletter   subscribers;  comments: comments;
// With no database and no GA4 (local runs, previews) every block comes from the stub dataset and stub: true is set.
import type { SqlClient } from "../comments/store";
import { getPublished } from "../items";
import { MODES, type Item, type Mode } from "../schema";
import { itemPath } from "../routes";
import { commentActivity, newsletterGrowth, weekBuckets } from "./activity";
import { getAnalyticsDb, utcDay } from "./db";
import { liveGa4, type Ga4Fetch } from "./ga4";
import { stubViews } from "./stub";
import { RANGE_DAYS, RANGES, type AnalyticsReport, type Range, type SourceState, type TopItem } from "./types";
import { viewsInRange } from "./views-daily";

export const TOP_PER_MODE = 5;

type ItemRef = Pick<Item, "mode" | "type" | "slug" | "title" | "publishedAt">;

export interface ReportDeps {
  db: SqlClient | null;
  /** Live GA4, or null when not configured. */
  ga4: Ga4Fetch | null;
  items: ItemRef[];
  now: Date;
}

const keyOf = (i: { mode: Mode; slug: string }) => `${i.mode}/${i.slug}`;

/** Top items per mode: ranked by site views, then GA4, published items only. */
export function rankTop(items: ItemRef[], site: Map<string, number> | null, ga4: Map<string, number> | null): Record<Mode, TopItem[]> {
  const out = Object.fromEntries(MODES.map((m) => [m, [] as TopItem[]])) as Record<Mode, TopItem[]>;
  for (const i of items) {
    const s = site ? (site.get(keyOf(i)) ?? 0) : null;
    const g = ga4 ? (ga4.get(keyOf(i)) ?? 0) : null;
    if (!s && !g) continue;
    out[i.mode].push({ mode: i.mode, slug: i.slug, title: i.title, path: itemPath(i), siteViews: s, ga4Views: g });
  }
  for (const m of MODES) {
    out[m].sort(
      (a, b) =>
        (b.siteViews ?? 0) - (a.siteViews ?? 0) || (b.ga4Views ?? 0) - (a.ga4Views ?? 0) || a.slug.localeCompare(b.slug),
    );
    out[m] = out[m].slice(0, TOP_PER_MODE);
  }
  return out;
}

async function settle<T>(p: () => Promise<T | null>): Promise<{ state: SourceState; value: T | null }> {
  try {
    const value = await p();
    return { state: value == null ? "off" : "live", value };
  } catch {
    return { state: "error", value: null };
  }
}

export async function buildAnalyticsReport({ db, ga4, items, now }: ReportDeps): Promise<AnalyticsReport> {
  const today = utcDay(now);
  const titleOf = new Map(items.map((i) => [keyOf(i), i.title]));
  const stub = !db && !ga4;

  const site = {} as Record<Range, { state: SourceState; value: Awaited<ReturnType<typeof viewsInRange>> | null }>;
  const ga = {} as Record<Range, { state: SourceState; value: Map<string, number> | null }>;
  await Promise.all(
    RANGES.map(async (r) => {
      [site[r], ga[r]] = await Promise.all([
        settle(async () => (db ? viewsInRange(db, today, RANGE_DAYS[r]) : null)),
        settle(async () => (ga4 ? ga4(r) : null)),
      ]);
    }),
  );

  const top = {} as AnalyticsReport["top"];
  for (const r of RANGES) {
    if (stub) top[r] = rankTop(items, null, stubViews(items, r));
    else top[r] = rankTop(items, site[r].value?.views ?? null, ga[r].value);
  }
  const siteState: SourceState = stub ? "stub" : site.week.state === "error" || site.month.state === "error" ? "error" : site.week.state;
  const ga4State: SourceState = stub ? "stub" : ga.week.state === "error" || ga.month.state === "error" ? "error" : ga.week.state;

  const [nl, cm] = await Promise.all([
    settle(async () => (db ? newsletterGrowth(db, today) : null)),
    settle(async () => (db ? commentActivity(db, today) : null)),
  ]);

  const emptyWeeks = weekBuckets(today);
  return {
    version: 1,
    generatedAt: now.toISOString(),
    stub,
    sources: {
      siteViews: siteState,
      ga4: ga4State,
      newsletter: stub ? "stub" : nl.state,
      comments: stub ? "stub" : cm.state,
    },
    siteViewsSince: site.month.value?.since ?? null,
    top,
    newsletter: stub
      ? { active: 0, weeks: emptyWeeks.map((b) => ({ ...b, confirmed: 0, unsubscribed: 0 })) }
      : { active: nl.value?.active ?? null, weeks: nl.value?.weeks ?? [] },
    comments: {
      weeks: cm.value?.weeks ?? [],
      mostDiscussed: (cm.value?.mostDiscussed ?? []).map((c) => ({ ...c, title: titleOf.get(keyOf(c)) ?? c.slug })),
    },
  };
}

/** The report for this deployment: Neon and live GA4 when configured, the stub dataset otherwise. */
export async function loadAnalyticsReport(now = new Date()): Promise<AnalyticsReport> {
  const items = getPublished();
  const db = await getAnalyticsDb().catch(() => null);
  return buildAnalyticsReport({ db, ga4: liveGa4(items), items, now });
}
