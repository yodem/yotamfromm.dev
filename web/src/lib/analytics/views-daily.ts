// A daily rollup of the site's counted views, so the admin can see a week or a month.
//
// views/store.ts keeps item_views (per visitor) for two days only and item_view_totals (all time) with no dates, so
// neither can answer "this week". item_view_daily holds one count per (item, UTC day) with no visitor data at all.
// It fills only from the day bumpDaily is wired into the view store's record() (a requested one-line hook), so the
// report says from when it has data instead of estimating the past.
import type { SqlClient } from "../comments/store";
import type { Mode } from "../schema";
import { addDays, hasTable } from "./db";

/** Daily counts older than this are deleted on every bump. */
export const DAILY_RETENTION_DAYS = 400;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS item_view_daily (
     mode TEXT NOT NULL,
     slug TEXT NOT NULL,
     day DATE NOT NULL,
     views INTEGER NOT NULL DEFAULT 0,
     PRIMARY KEY (mode, slug, day)
   )`,
  `CREATE INDEX IF NOT EXISTS item_view_daily_day_idx ON item_view_daily (day)`,
];

const readyFor = new WeakMap<SqlClient, Promise<void>>();
export function ensureDailyTable(db: SqlClient): Promise<void> {
  let p = readyFor.get(db);
  if (!p) {
    p = (async () => {
      for (const stmt of SCHEMA) await db.query(stmt);
    })().catch((err) => {
      readyFor.delete(db);
      throw err;
    });
    readyFor.set(db, p);
  }
  return p;
}

/** Adds one counted view to the item's day. Call it only when record() returned counted: true. */
export async function bumpDaily(db: SqlClient, hit: { mode: Mode; slug: string; day: string }): Promise<void> {
  await ensureDailyTable(db);
  await db.query(`DELETE FROM item_view_daily WHERE day < $1::date - $2::int`, [hit.day, DAILY_RETENTION_DAYS]);
  await db.query(
    `INSERT INTO item_view_daily (mode, slug, day, views) VALUES ($1, $2, $3::date, 1)
     ON CONFLICT (mode, slug, day) DO UPDATE SET views = item_view_daily.views + 1`,
    [hit.mode, hit.slug, hit.day],
  );
}

export interface DailyViews {
  /** First day with any data, or null when the table is empty or missing. */
  since: string | null;
  /** Views per "mode/slug" in the `days` days ending `today` (inclusive). */
  views: Map<string, number>;
}

export async function viewsInRange(db: SqlClient, today: string, days: number): Promise<DailyViews> {
  if (!(await hasTable(db, "item_view_daily"))) return { since: null, views: new Map() };
  const first = await db.query(`SELECT min(day)::text AS d FROM item_view_daily`);
  const since = first[0]?.d ? String(first[0].d).slice(0, 10) : null;
  const rows = await db.query(
    `SELECT mode, slug, sum(views)::int AS n FROM item_view_daily
     WHERE day > $1::date AND day <= $2::date GROUP BY mode, slug`,
    [addDays(today, -days), today],
  );
  const views = new Map<string, number>();
  for (const r of rows) views.set(`${r.mode}/${r.slug}`, Number(r.n));
  return { since, views };
}
