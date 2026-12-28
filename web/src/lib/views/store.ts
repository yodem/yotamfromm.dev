// View counts (spec P6), in the same database as the comments (PGlite locally, Neon in production).
//   item_views        one row per (item, UTC day, visitor key): the "once per visitor per item per day" rule.
//                     Rows older than yesterday are deleted on every write, so no visitor key outlives two days.
//   item_view_totals  the running count per item: what pages show, and what survives the pruning.
import { isStubEnabled } from "../config";
import type { SqlClient } from "../comments/store";
import type { ItemKey } from "./validate";
import { keyOf } from "./validate";
import { bumpDaily } from "@/lib/analytics/views-daily";

export interface ViewHit extends ItemKey {
  /** UTC day, YYYY-MM-DD (visitor.ts dayKey). */
  day: string;
  /** Daily-salted HMAC of IP + user agent. */
  visitor: string;
  /** Daily-salted HMAC of the IP alone (rate limit). */
  ip: string;
}

export interface ViewRule {
  max: number;
  windowMs: number;
}

export interface ViewStore {
  /** Counts the hit unless this visitor already viewed the item today or the IP is over `rule`. Never throws on a refusal. */
  record(hit: ViewHit, rule: ViewRule): Promise<{ counted: boolean; views: number }>;
  /** Totals for many items in one query. Items never viewed are absent from the map. */
  counts(keys: ItemKey[]): Promise<Map<string, number>>;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS item_views (
     mode TEXT NOT NULL,
     slug TEXT NOT NULL,
     day DATE NOT NULL,
     visitor TEXT NOT NULL,
     ip TEXT NOT NULL,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     PRIMARY KEY (mode, slug, day, visitor)
   )`,
  `CREATE INDEX IF NOT EXISTS item_views_ip_idx ON item_views (ip, created_at)`,
  `CREATE INDEX IF NOT EXISTS item_views_day_idx ON item_views (day)`,
  `CREATE TABLE IF NOT EXISTS item_view_totals (
     mode TEXT NOT NULL,
     slug TEXT NOT NULL,
     views BIGINT NOT NULL DEFAULT 0,
     PRIMARY KEY (mode, slug)
   )`,
  // R3 migration (idempotent): the middle mode was renamed "between" → "together". mode is part of both primary
  // keys, so rows are moved, not updated: each is one statement (DELETE ... RETURNING feeding the INSERT), so two
  // cold starts running it at once cannot count a row twice. Totals are summed if a together row already exists.
  `WITH moved AS (DELETE FROM item_view_totals WHERE mode = 'between' RETURNING slug, views)
   INSERT INTO item_view_totals (mode, slug, views) SELECT 'together', slug, views FROM moved
   ON CONFLICT (mode, slug) DO UPDATE SET views = item_view_totals.views + EXCLUDED.views`,
  `WITH moved AS (DELETE FROM item_views WHERE mode = 'between' RETURNING slug, day, visitor, ip, created_at)
   INSERT INTO item_views (mode, slug, day, visitor, ip, created_at)
   SELECT 'together', slug, day, visitor, ip, created_at FROM moved
   ON CONFLICT (mode, slug, day, visitor) DO NOTHING`,
];

/** All SQL is parameterised; nothing from a request is ever concatenated into a statement. */
export function createViewStore(db: SqlClient): ViewStore {
  let ready: Promise<void> | null = null;
  const init = () =>
    (ready ??= (async () => {
      for (const stmt of SCHEMA) await db.query(stmt);
    })().catch((err) => {
      ready = null; // a transient failure must not poison the store: the next request retries the schema
      throw err;
    }));

  const total = async (k: ItemKey): Promise<number> => {
    const rows = await db.query(`SELECT views FROM item_view_totals WHERE mode = $1 AND slug = $2`, [k.mode, k.slug]);
    return Number(rows[0]?.views ?? 0);
  };

  return {
    async record(hit, rule) {
      await init();
      // Privacy: visitor keys live for the current and the previous UTC day only.
      await db.query(`DELETE FROM item_views WHERE day < $1::date - 1`, [hit.day]);
      // One statement: the dedup insert (the primary key makes duplicates a no-op, also under concurrency), gated by
      // the IP's recent count, and the total bumped only when a row was really inserted.
      const rows = await db.query(
        `WITH ins AS (
           INSERT INTO item_views (mode, slug, day, visitor, ip)
           SELECT $1::text, $2::text, $3::date, $4::text, $5::text
           WHERE (SELECT count(*) FROM item_views
                  WHERE ip = $5::text AND created_at > now() - ($6::int * interval '1 millisecond')) < $7::int
           ON CONFLICT DO NOTHING
           RETURNING 1
         ), up AS (
           INSERT INTO item_view_totals (mode, slug, views)
           SELECT $1::text, $2::text, 1 FROM ins
           ON CONFLICT (mode, slug) DO UPDATE SET views = item_view_totals.views + 1
           RETURNING views
         )
         SELECT (SELECT views FROM up) AS views`,
        [hit.mode, hit.slug, hit.day, hit.visitor, hit.ip, rule.windowMs, rule.max],
      );
      const views = rows[0]?.views;
      if (views != null) {
        // E4: the per-day rollup for the analytics screen; a rollup failure never fails a view.
        await bumpDaily(db, { mode: hit.mode, slug: hit.slug, day: hit.day }).catch(() => {});
        return { counted: true, views: Number(views) };
      }
      return { counted: false, views: await total(hit) };
    },
    async counts(keys) {
      const out = new Map<string, number>();
      if (keys.length === 0) return out;
      await init();
      const rows = await db.query(
        `SELECT t.mode, t.slug, t.views FROM item_view_totals t
         JOIN unnest($1::text[], $2::text[]) AS k(mode, slug) ON t.mode = k.mode AND t.slug = k.slug`,
        [keys.map((k) => k.mode), keys.map((k) => k.slug)],
      );
      for (const r of rows) out.set(keyOf({ mode: r.mode as ItemKey["mode"], slug: String(r.slug) }), Number(r.views));
      return out;
    },
  };
}

const g = globalThis as unknown as { __viewStore?: Promise<ViewStore> };

/** Runs `make` and drops the cached promise if it rejects, so a failed setup is retried by the next request. */
function uncached(make: () => Promise<ViewStore>): Promise<ViewStore> {
  return make().catch((err) => {
    g.__viewStore = undefined;
    throw err;
  });
}

/**
 * The view store for this deployment, or null when not configured. PGlite only with the stub (E2E_STUB=1, not on
 * Vercel); Neon when DATABASE_URL is set. Both are imported dynamically so an unconfigured build loads neither.
 */
export function getViewStore(): Promise<ViewStore | null> {
  if (isStubEnabled()) {
    return (g.__viewStore ??= uncached(async () => {
      const { createPgliteClient } = await import("../comments/pglite");
      return createViewStore(await createPgliteClient());
    }));
  }
  if (process.env.DATABASE_URL) {
    return (g.__viewStore ??= uncached(async () => {
      const { createNeonClient } = await import("../comments/neon");
      return createViewStore(await createNeonClient(process.env.DATABASE_URL as string));
    }));
  }
  return Promise.resolve(null);
}
