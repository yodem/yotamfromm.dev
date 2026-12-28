// What the admin dashboard reads (r10b AD1, R-UX-39), server side only. Every number comes from a store through its
// existing functions; nothing here writes. Each source fails on its own: a store that is down or unconfigured turns
// its block into one plain sentence, never an error page and never a made-up zero.
import { isItemPublished } from "@/components/admin/ai/data";
import { runStoreOrNull } from "@/components/admin/ai/load";
import { isStubEnabled } from "@/lib/config";
import { commentsEnabled } from "@/lib/comments/config";
import { getCommentStore } from "@/lib/comments/store";
import { getAnalyticsDb, utcDay } from "@/lib/analytics/db";
import { liveGa4 } from "@/lib/analytics/ga4";
import { rankTop } from "@/lib/analytics/report";
import { stubViews } from "@/lib/analytics/stub";
import { RANGE_DAYS, type Range, type TopItem } from "@/lib/analytics/types";
import { viewsInRange } from "@/lib/analytics/views-daily";
import { readLabels, recentItems } from "@/lib/cms/rows";
import type { Row } from "@/lib/cms/list";
import { listItems } from "@/lib/editor";
import { getPublished } from "@/lib/items";
import { isoWeek } from "@/lib/pipeline-runs/stages";
import { readTopics } from "@/lib/topics/store";
import { contentByMode, newComments, topOverall, totalViews, type ModeCount } from "./counts";

/** "New" comments: the ones that arrived in this many days. */
export const COMMENT_DAYS = 7;
/** How many comments the dashboard reads to count the new ones (the store's own recent list). */
const COMMENT_SCAN = 200;
export const RECENT_CHANGES = 5;

export interface Waiting {
  /** null when the run table is not configured here. */
  runs: { draftsReady: number; proposals: number; failed: number } | null;
  /** null when the content folder cannot be read (a malformed item): the other blocks still render. */
  cmsDrafts: number | null;
  /** Proposed topics in topics.yaml; null when the file is unreadable. */
  topics: number | null;
  /** null when comments are not configured (or the store is down). */
  comments: number | null;
}

export interface Reading {
  state: "live" | "stub" | "off" | "error";
  source: "site" | "ga4" | "stub" | null;
  week: number | null;
  month: number | null;
  top: TopItem[];
}

export interface Dashboard {
  waiting: Waiting;
  content: ModeCount[] | null;
  reading: Reading;
  recent: Array<{ row: Row; changed: string }> | null;
}

async function loadWaiting(now: Date): Promise<Waiting> {
  const store = await runStoreOrNull();
  let runs: Waiting["runs"] = null;
  if (store) {
    try {
      const week = isoWeek(now);
      const [ready, awaiting, recent] = await Promise.all([store.byStatus("draft-ready"), store.byStatus("awaiting-approval"), store.list(200)]);
      // A draft-ready run whose item he already published waits for nothing.
      const open = await Promise.all(ready.map(async (r) => !(await isItemPublished(r.draftPath))));
      runs = {
        draftsReady: open.filter(Boolean).length,
        proposals: awaiting.length,
        failed: recent.filter((r) => r.week === week && (r.status === "failed" || r.status === "over-budget")).length,
      };
    } catch {
      runs = null;
    }
  }
  let topics: number | null = null;
  try {
    topics = (await readTopics()).topics.filter((t) => t.status === "proposed").length;
  } catch {
    topics = null;
  }
  let comments: number | null = null;
  if (commentsEnabled()) {
    try {
      const s = await getCommentStore();
      comments = s ? newComments(await s.listRecent(COMMENT_SCAN), now, COMMENT_DAYS) : null;
    } catch {
      comments = null;
    }
  }
  let cmsDrafts: number | null = null;
  try {
    cmsDrafts = listItems().filter((i) => i.status === "draft").length;
  } catch {
    cmsDrafts = null;
  }
  return { runs, cmsDrafts, topics, comments };
}

/**
 * Views for 7 and 30 days and the top 5: the site's daily counts when the database is set, else GA4, else (test stub
 * only) the labelled stub dataset. Without any of them the block says the counter is not configured.
 */
async function loadReading(now: Date): Promise<Reading> {
  let items: ReturnType<typeof getPublished>;
  try {
    items = getPublished();
  } catch {
    return { state: "error", source: null, week: null, month: null, top: [] };
  }
  const db = await getAnalyticsDb().catch(() => undefined);
  if (db === undefined) return { state: "error", source: null, week: null, month: null, top: [] };
  const ga4 = liveGa4(items);
  try {
    const maps = {} as Record<Range, Map<string, number>>;
    let source: Reading["source"];
    if (db) {
      source = "site";
      for (const r of ["week", "month"] as const) maps[r] = (await viewsInRange(db, utcDay(now), RANGE_DAYS[r])).views;
    } else if (ga4) {
      source = "ga4";
      for (const r of ["week", "month"] as const) maps[r] = await ga4(r);
    } else if (isStubEnabled()) {
      source = "stub";
      for (const r of ["week", "month"] as const) maps[r] = stubViews(items, r);
    } else {
      return { state: "off", source: null, week: null, month: null, top: [] };
    }
    const perMode = source === "ga4" ? rankTop(items, null, maps.month) : rankTop(items, maps.month, null);
    return {
      state: source === "stub" ? "stub" : "live",
      source,
      week: totalViews(maps.week),
      month: totalViews(maps.month),
      top: topOverall(perMode),
    };
  } catch {
    return { state: "error", source: null, week: null, month: null, top: [] };
  }
}

export async function loadDashboard(now = new Date()): Promise<Dashboard> {
  let content: ModeCount[] | null = null;
  let recent: Dashboard["recent"] = null;
  try {
    const series = Object.values(readLabels().series).map((s) => s.mode);
    content = contentByMode(listItems(), series);
    recent = recentItems(RECENT_CHANGES);
  } catch {
    content = null;
  }
  const [waiting, reading] = await Promise.all([loadWaiting(now), loadReading(now)]);
  return { waiting, content, reading, recent };
}
