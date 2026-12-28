// Agent fetches and export clicks (r6 G28), in the same database as the view counts (PGlite locally, Neon live).
//   agent_export_visitors  one row per (UTC day, kind, page, visitor key): the unique-visitor count. Rows older than
//                          yesterday are deleted on every write, so no visitor key outlives two days.
//   agent_export_daily     the aggregate per (day, kind, page, UA family, agent name): hits and unique visitors. This
//                          is what the admin view reads, and it holds no visitor key at all.
// The same privacy rules as views: the visitor is a daily-salted HMAC of IP + user agent, the rate-limit key a
// daily-salted HMAC of the IP alone (views/visitor.ts). No raw IP and no raw user agent is ever written.
import { isStubEnabled } from "../config";
import type { SqlClient } from "../comments/store";
import type { UaFamily } from "../agents/ua";

/** What was fetched or clicked. */
export const EXPORT_KINDS = [
  "llms",
  "llms-full",
  "md",
  "export-md",
  "export-md-copy",
  "export-pdf",
  "export-docx",
  "export-agents",
] as const;
export type ExportKind = (typeof EXPORT_KINDS)[number];

export interface ExportHit {
  kind: ExportKind;
  /** The page path ("/philosopher/posts/x/"), "/llms.txt" or "/llms-full.txt". Always a known public path. */
  path: string;
  family: UaFamily;
  /** A fixed agent name (agents/ua.ts), "bot" or "browser". */
  agent: string;
  day: string;
  /** Daily-salted HMAC of IP + user agent. */
  visitor: string;
  /** Daily-salted HMAC of the IP alone (rate limit). */
  ip: string;
}

export interface ExportRule {
  max: number;
  windowMs: number;
}

/** New (unique) rows per IP key: 600 per 10 minutes, so a crawler reading the whole site still counts. */
export const EXPORT_RATE_LIMIT: ExportRule = { max: 600, windowMs: 10 * 60_000 };

export interface ExportRow {
  day: string;
  kind: string;
  path: string;
  family: string;
  agent: string;
  hits: number;
  visitors: number;
}

export interface ExportStore {
  /** Counts the hit unless the IP is over `rule`. Never throws on a refusal. */
  record(hit: ExportHit, rule?: ExportRule): Promise<{ counted: boolean }>;
  /** The daily aggregate rows from `sinceDay` (inclusive, YYYY-MM-DD), newest day first. */
  rows(sinceDay: string): Promise<ExportRow[]>;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS agent_export_visitors (
     day DATE NOT NULL,
     kind TEXT NOT NULL,
     path TEXT NOT NULL,
     visitor TEXT NOT NULL,
     ip TEXT NOT NULL,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     PRIMARY KEY (day, kind, path, visitor)
   )`,
  `CREATE INDEX IF NOT EXISTS agent_export_visitors_ip_idx ON agent_export_visitors (ip, created_at)`,
  `CREATE TABLE IF NOT EXISTS agent_export_daily (
     day DATE NOT NULL,
     kind TEXT NOT NULL,
     path TEXT NOT NULL,
     family TEXT NOT NULL,
     agent TEXT NOT NULL,
     hits BIGINT NOT NULL DEFAULT 0,
     visitors BIGINT NOT NULL DEFAULT 0,
     PRIMARY KEY (day, kind, path, family, agent)
   )`,
];

const isoDay = (v: unknown): string => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10));

/** All SQL is parameterised; nothing from a request is concatenated into a statement. */
export function createExportStore(db: SqlClient): ExportStore {
  let ready: Promise<void> | null = null;
  const init = () =>
    (ready ??= (async () => {
      for (const stmt of SCHEMA) await db.query(stmt);
    })().catch((err) => {
      ready = null;
      throw err;
    }));

  return {
    async record(hit, rule = EXPORT_RATE_LIMIT) {
      await init();
      await db.query(`DELETE FROM agent_export_visitors WHERE day < $1::date - 1`, [hit.day]);
      // One statement: the IP gate, the unique-visitor insert (a duplicate is a no-op, also under concurrency) and the
      // daily aggregate bumped by one hit and by one visitor only when the visitor row was new.
      const rows = await db.query(
        `WITH allowed AS (
           SELECT (SELECT count(*) FROM agent_export_visitors
                   WHERE ip = $5::text AND created_at > now() - ($6::int * interval '1 millisecond')) < $7::int AS ok
         ), ins AS (
           INSERT INTO agent_export_visitors (day, kind, path, visitor, ip)
           SELECT $1::date, $2::text, $3::text, $4::text, $5::text WHERE (SELECT ok FROM allowed)
           ON CONFLICT DO NOTHING
           RETURNING 1
         ), up AS (
           INSERT INTO agent_export_daily (day, kind, path, family, agent, hits, visitors)
           SELECT $1::date, $2::text, $3::text, $8::text, $9::text, 1, (SELECT count(*) FROM ins)
           WHERE (SELECT ok FROM allowed)
           ON CONFLICT (day, kind, path, family, agent) DO UPDATE
             SET hits = agent_export_daily.hits + 1, visitors = agent_export_daily.visitors + EXCLUDED.visitors
           RETURNING hits
         )
         SELECT (SELECT hits FROM up) AS hits`,
        [hit.day, hit.kind, hit.path, hit.visitor, hit.ip, rule.windowMs, rule.max, hit.family, hit.agent],
      );
      return { counted: rows[0]?.hits != null };
    },
    async rows(sinceDay) {
      await init();
      const rows = await db.query(
        `SELECT day, kind, path, family, agent, hits, visitors FROM agent_export_daily
         WHERE day >= $1::date ORDER BY day DESC, hits DESC, path ASC LIMIT 5000`,
        [sinceDay],
      );
      return rows.map((r) => ({
        day: isoDay(r.day),
        kind: String(r.kind),
        path: String(r.path),
        family: String(r.family),
        agent: String(r.agent),
        hits: Number(r.hits),
        visitors: Number(r.visitors),
      }));
    },
  };
}

const g = globalThis as unknown as { __exportStore?: Promise<ExportStore> };

function uncached(make: () => Promise<ExportStore>): Promise<ExportStore> {
  return make().catch((err) => {
    g.__exportStore = undefined;
    throw err;
  });
}

/** The store for this deployment, or null when no database is configured (then nothing is counted). */
export function getExportStore(): Promise<ExportStore | null> {
  if (isStubEnabled()) {
    return (g.__exportStore ??= uncached(async () => {
      const { createPgliteClient } = await import("../comments/pglite");
      return createExportStore(await createPgliteClient());
    }));
  }
  if (process.env.DATABASE_URL) {
    return (g.__exportStore ??= uncached(async () => {
      const { createNeonClient } = await import("../comments/neon");
      return createExportStore(await createNeonClient(process.env.DATABASE_URL as string));
    }));
  }
  return Promise.resolve(null);
}
