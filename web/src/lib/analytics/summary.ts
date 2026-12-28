// The weekly analytics summary for /content ideate (E1/E4): what resonated in the last 7 days, as small, versioned
// JSON. It is built from the report alone (pure), so the admin route, a dev-server script and the tests all get the
// same shape. stub: true travels with any fixture numbers so ideate never treats them as real reader interest.
import { MODES, type Mode } from "../schema";
import { loadAnalyticsReport } from "./report";
import type { AnalyticsReport, SourceState } from "./types";

export interface WeeklySummary {
  kind: "yotam-site.analytics.weekly";
  version: 1;
  generatedAt: string;
  window: { days: 7; end: string };
  stub: boolean;
  sources: AnalyticsReport["sources"];
  /** Read this before trusting a number: what is missing or made up. */
  caveats: string[];
  topByMode: Record<Mode, { slug: string; title: string; path: string; siteViews: number | null; ga4Views: number | null }[]>;
  mostDiscussed: { mode: Mode; slug: string; title: string; count: number }[];
  comments: { visible: Record<Mode, number>; hidden: number } | null;
  newsletter: { active: number | null; confirmed: number; unsubscribed: number } | null;
}

const CAVEAT: Partial<Record<SourceState, (name: string) => string>> = {
  stub: (n) => `${n}: stub fixture, not real data`,
  off: (n) => `${n}: not configured`,
  error: (n) => `${n}: failed to load this time`,
};

export function buildWeeklySummary(report: AnalyticsReport): WeeklySummary {
  const caveats: string[] = [];
  for (const [name, state] of Object.entries(report.sources)) {
    const c = CAVEAT[state as SourceState];
    if (c) caveats.push(c(name));
  }
  if (!report.stub && report.siteViewsSince) caveats.push(`siteViews: daily counts start ${report.siteViewsSince}`);
  const week = report.comments.weeks[0];
  const nl = report.newsletter.weeks[0];
  return {
    kind: "yotam-site.analytics.weekly",
    version: 1,
    generatedAt: report.generatedAt,
    window: { days: 7, end: report.generatedAt.slice(0, 10) },
    stub: report.stub,
    sources: report.sources,
    caveats,
    topByMode: Object.fromEntries(
      MODES.map((m) => [m, report.top.week[m].map(({ slug, title, path, siteViews, ga4Views }) => ({ slug, title, path, siteViews, ga4Views }))]),
    ) as WeeklySummary["topByMode"],
    mostDiscussed: report.comments.mostDiscussed,
    comments: week ? { visible: week.visible, hidden: week.hidden } : null,
    newsletter: nl ? { active: report.newsletter.active, confirmed: nl.confirmed, unsubscribed: nl.unsubscribed } : null,
  };
}

/** The summary for this deployment (live sources when configured, the labelled stub otherwise). */
export async function loadWeeklySummary(now = new Date()): Promise<WeeklySummary> {
  return buildWeeklySummary(await loadAnalyticsReport(now));
}
