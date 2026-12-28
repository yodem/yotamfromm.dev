// The daily index report: which pages Google has not indexed, split so that an inspection failure is never reported
// as "not indexed". No API error text and no token is in here.
import type { InspectOutcome } from "./gsc";

export interface NotIndexedPage {
  url: string;
  coverageState: string;
  lastCrawlTime: string | null;
}

export interface IndexReport {
  notIndexed: NotIndexedPage[];
  /** URLs whose inspection failed. */
  errors: string[];
  /** URLs the time budget never reached. */
  uninspected: string[];
}

const DAY_MS = 86_400_000;
const GRACE_DAYS = 2;

/**
 * notIndexed: verdict is not PASS and the page has been live 2+ days. `published` maps a URL to the day (YYYY-MM-DD) it
 * went live; a URL without one (a static page) counts as long live.
 */
export function splitReport(outcome: InspectOutcome, published: Record<string, string>, now: Date): IndexReport {
  const report: IndexReport = { notIndexed: [], errors: [], uninspected: [...outcome.uninspected] };
  for (const r of outcome.results) {
    if ("error" in r) {
      report.errors.push(r.url);
      continue;
    }
    if (r.verdict === "PASS") continue;
    const day = published[r.url];
    const liveSince = day ? Date.parse(`${day}T00:00:00Z`) : NaN;
    if (Number.isFinite(liveSince) && now.getTime() - liveSince < GRACE_DAYS * DAY_MS) continue;
    report.notIndexed.push({ url: r.url, coverageState: r.coverageState, lastCrawlTime: r.lastCrawlTime });
  }
  return report;
}
