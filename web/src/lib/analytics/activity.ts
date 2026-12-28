// Newsletter growth and comment activity, read straight from the tables the newsletter and comment stores own.
// Counts only: no address, no name, no comment text leaves these queries. Weeks are rolling 7-day buckets ending
// today (UTC), newest first, so "this week" means the last 7 days on every screen.
import type { SqlClient } from "../comments/store";
import { MODES, type Mode } from "../schema";
import type { CommentWeek, NewsletterWeek, WeekBucket } from "./types";
import { addDays, hasTable } from "./db";

export const WEEKS = 8;

/** Buckets newest first: [today-6, today], [today-13, today-7], ... */
export function weekBuckets(today: string, weeks = WEEKS): WeekBucket[] {
  return Array.from({ length: weeks }, (_, n) => ({ start: addDays(today, -7 * n - 6), end: addDays(today, -7 * n) }));
}

// Bucket index of a timestamp column: 0 for the last 7 days. Days are UTC calendar days.
const bucketOf = (col: string) => `floor(($1::date - (${col} AT TIME ZONE 'UTC')::date) / 7)::int`;

export async function newsletterGrowth(
  db: SqlClient,
  today: string,
  weeks = WEEKS,
): Promise<{ active: number; weeks: NewsletterWeek[] } | null> {
  if (!(await hasTable(db, "subscribers"))) return null;
  const out: NewsletterWeek[] = weekBuckets(today, weeks).map((b) => ({ ...b, confirmed: 0, unsubscribed: 0 }));
  const rows = await db.query(
    `SELECT 'c' AS kind, ${bucketOf("confirmed_at")} AS w, count(*)::int AS n FROM subscribers
       WHERE confirmed_at IS NOT NULL AND (confirmed_at AT TIME ZONE 'UTC')::date <= $1::date GROUP BY w
     UNION ALL
     SELECT 'u' AS kind, ${bucketOf("unsubscribed_at")} AS w, count(*)::int AS n FROM subscribers
       WHERE unsubscribed_at IS NOT NULL AND (unsubscribed_at AT TIME ZONE 'UTC')::date <= $1::date GROUP BY w`,
    [today],
  );
  for (const r of rows) {
    const w = out[Number(r.w)];
    if (!w) continue;
    if (r.kind === "c") w.confirmed = Number(r.n);
    else w.unsubscribed = Number(r.n);
  }
  const active = await db.query(`SELECT count(*)::int AS n FROM subscribers WHERE status = 'active' AND NOT paused`);
  return { active: Number(active[0]?.n ?? 0), weeks: out };
}

const zeroModes = (): Record<Mode, number> => Object.fromEntries(MODES.map((m) => [m, 0])) as Record<Mode, number>;

export async function commentActivity(
  db: SqlClient,
  today: string,
  weeks = WEEKS,
): Promise<{ weeks: CommentWeek[]; mostDiscussed: { mode: Mode; slug: string; count: number }[] } | null> {
  if (!(await hasTable(db, "comments"))) return null;
  const out: CommentWeek[] = weekBuckets(today, weeks).map((b) => ({ ...b, visible: zeroModes(), hidden: 0 }));
  const rows = await db.query(
    `SELECT mode, status = 'visible' AS shown, ${bucketOf("created_at")} AS w, count(*)::int AS n FROM comments
     WHERE (created_at AT TIME ZONE 'UTC')::date <= $1::date
       AND (created_at AT TIME ZONE 'UTC')::date > $1::date - $2::int
     GROUP BY mode, shown, w`,
    [today, weeks * 7],
  );
  for (const r of rows) {
    const w = out[Number(r.w)];
    if (!w) continue;
    const mode = String(r.mode) as Mode;
    if (r.shown === true && mode in w.visible) w.visible[mode] += Number(r.n);
    else w.hidden += Number(r.n);
  }
  const top = await db.query(
    `SELECT mode, post_slug, count(*)::int AS n FROM comments
     WHERE status = 'visible' AND (created_at AT TIME ZONE 'UTC')::date > $1::date - 30
       AND (created_at AT TIME ZONE 'UTC')::date <= $1::date
     GROUP BY mode, post_slug ORDER BY n DESC, mode, post_slug LIMIT 5`,
    [today],
  );
  return {
    weeks: out,
    mostDiscussed: top.map((r) => ({ mode: String(r.mode) as Mode, slug: String(r.post_slug), count: Number(r.n) })),
  };
}
