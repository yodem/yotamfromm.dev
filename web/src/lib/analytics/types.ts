// Shapes shared by the analytics report (admin screen) and the weekly summary (/content ideate).
import type { Mode } from "../schema";

export type Range = "week" | "month";
export const RANGES: readonly Range[] = ["week", "month"];
export const RANGE_DAYS: Record<Range, number> = { week: 7, month: 30 };

/** Where a block of numbers came from. "stub" numbers are a fixture and must never be read as real. */
export type SourceState = "live" | "stub" | "off" | "error";

export interface TopItem {
  mode: Mode;
  slug: string;
  title: string;
  /** The item's page on the site. */
  path: string;
  /** Counted site views (one per visitor per item per day) in the range; null when the site counts are off. */
  siteViews: number | null;
  /** GA4 screenPageViews in the range; null when GA4 is off or failed. */
  ga4Views: number | null;
}

export interface WeekBucket {
  /** First UTC day of the 7-day bucket (YYYY-MM-DD). Buckets are rolling, ending today. */
  start: string;
  end: string;
}

export interface NewsletterWeek extends WeekBucket {
  confirmed: number;
  unsubscribed: number;
}

export interface CommentWeek extends WeekBucket {
  /** New comments that are still visible, per mode. */
  visible: Record<Mode, number>;
  /** New comments later removed by the admin or deleted by their author. */
  hidden: number;
}

export interface AnalyticsReport {
  version: 1;
  generatedAt: string;
  /** True when ANY number below comes from the stub fixture. */
  stub: boolean;
  sources: { siteViews: SourceState; ga4: SourceState; newsletter: SourceState; comments: SourceState };
  /** The first day the site's daily view rollup has data, or null when it has none yet. */
  siteViewsSince: string | null;
  top: Record<Range, Record<Mode, TopItem[]>>;
  newsletter: { active: number | null; weeks: NewsletterWeek[] };
  comments: { weeks: CommentWeek[]; mostDiscussed: { mode: Mode; slug: string; title: string; count: number }[] };
}
