// The run table of the weekly pipeline (E7): every claim, stage result, proposal and approval, in the site's database
// (Neon in production, PGlite in tests and local stub runs). The dev-server job reaches it only through the signed
// webhook; it holds no database credentials.
//
// No double runs, enforced by the database and not by the caller:
//   - one running run at a time, anywhere (partial unique index);
//   - one live stage 1 per mode and week, one live stage 2 per approved outline, one live run per topic;
//   - at most MAX_RUNS_PER_WEEK claims per ISO week, counted inside the claim transaction under an advisory lock;
//   - a running run whose lease lapsed (a crashed job) is marked failed by the next claim, so a retry can start.
import { isStubEnabled } from "../config";
import type { SqlClient } from "../comments/store";
import { LEASE_MS, MAX_RUNS_PER_WEEK, type PipelineMode, type RunStatus, type Stage, type Trigger } from "./stages";

export interface PipelineRun {
  id: number;
  week: string;
  mode: PipelineMode;
  stage: Stage;
  status: RunStatus;
  trigger: Trigger;
  topicKey: string;
  topicTitle: string;
  slug: string;
  parentId: number | null;
  startedAt: string;
  finishedAt: string | null;
  tokens: number;
  error: string | null;
  proposalThesis: string | null;
  proposalOutline: string | null;
  approvedThesis: string | null;
  approvedOutline: string | null;
  approvedAt: string | null;
  draftTitle: string | null;
  draftPath: string | null;
  draftMarkdown: string | null;
  previewUrl: string | null;
}

export interface ClaimRequest {
  week: string;
  mode: PipelineMode;
  stage: Stage;
  trigger: Trigger;
  /** Stage 1 only: the topic picked from the backlog. Stage 2 inherits the approved stage-1 run's topic. */
  topic?: { key: string; title: string; slug: string };
}

export type ClaimRefusal = "cap" | "busy" | "duplicate" | "topic-used" | "no-approved-outline";
export type ClaimResult = { ok: true; run: PipelineRun } | { ok: false; reason: ClaimRefusal };

export interface FinishReport {
  status: RunStatus;
  tokens: number;
  error?: string | null;
  proposal?: { thesis: string; outline: string };
  draft?: { title: string; path: string; markdown: string; previewUrl: string | null };
}

export interface RunStore {
  claim(req: ClaimRequest, now: Date): Promise<ClaimResult>;
  /** Extends the lease of a running run; false when it is not running (expired, finished or unknown). */
  heartbeat(id: number, tokens: number, now: Date): Promise<boolean>;
  /** running → a finish status allowed for its stage; false otherwise (the row is left unchanged). */
  finish(id: number, report: FinishReport, now: Date): Promise<PipelineRun | null>;
  /** awaiting-approval → approved, with his thesis and the outline he kept. */
  approve(id: number, thesis: string, outline: string, now: Date): Promise<PipelineRun | null>;
  /** awaiting-approval → rejected (the topic may come back another week). */
  reject(id: number, now: Date): Promise<PipelineRun | null>;
  get(id: number): Promise<PipelineRun | null>;
  list(limit: number): Promise<PipelineRun[]>;
  byStatus(status: RunStatus): Promise<PipelineRun[]>;
  weekCount(week: string): Promise<number>;
  /** Topic keys with a live or finished stage-1 run (the job skips them when picking). */
  usedTopics(): Promise<string[]>;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS pipeline_runs (
     id SERIAL PRIMARY KEY,
     week TEXT NOT NULL,
     mode TEXT NOT NULL CHECK (mode IN ('developer', 'together', 'philosopher')),
     stage INTEGER NOT NULL CHECK (stage IN (1, 2)),
     status TEXT NOT NULL CHECK (status IN ('running', 'awaiting-approval', 'approved', 'rejected', 'draft-ready', 'failed', 'over-budget')),
     trigger TEXT NOT NULL CHECK (trigger IN ('schedule', 'manual', 'dry-run')),
     topic_key TEXT NOT NULL,
     topic_title TEXT NOT NULL,
     slug TEXT NOT NULL,
     parent_id INTEGER REFERENCES pipeline_runs (id),
     started_at TIMESTAMPTZ NOT NULL,
     finished_at TIMESTAMPTZ,
     lease_until TIMESTAMPTZ,
     tokens INTEGER NOT NULL DEFAULT 0,
     error TEXT,
     proposal_thesis TEXT,
     proposal_outline TEXT,
     approved_thesis TEXT,
     approved_outline TEXT,
     approved_at TIMESTAMPTZ,
     draft_title TEXT,
     draft_path TEXT,
     draft_markdown TEXT,
     preview_url TEXT
   )`,
  `CREATE INDEX IF NOT EXISTS pipeline_runs_week_idx ON pipeline_runs (week)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS pipeline_runs_one_running ON pipeline_runs ((true)) WHERE status = 'running'`,
  `CREATE UNIQUE INDEX IF NOT EXISTS pipeline_runs_stage1_live ON pipeline_runs (week, mode)
     WHERE stage = 1 AND status IN ('running', 'awaiting-approval', 'approved')`,
  `CREATE UNIQUE INDEX IF NOT EXISTS pipeline_runs_stage2_live ON pipeline_runs (parent_id)
     WHERE stage = 2 AND status IN ('running', 'draft-ready')`,
  `CREATE UNIQUE INDEX IF NOT EXISTS pipeline_runs_topic_live ON pipeline_runs (topic_key)
     WHERE stage = 1 AND status IN ('running', 'awaiting-approval', 'approved')`,
];

const COLS = `id, week, mode, stage, status, trigger, topic_key, topic_title, slug, parent_id, started_at, finished_at, tokens,
  error, proposal_thesis, proposal_outline, approved_thesis, approved_outline, approved_at, draft_title, draft_path,
  draft_markdown, preview_url`;
const str = (v: unknown) => (v == null ? null : String(v));
const isoOrNull = (v: unknown) => (v == null ? null : new Date(v as string).toISOString());
const row = (r: Record<string, unknown>): PipelineRun => ({
  id: Number(r.id),
  week: String(r.week),
  mode: r.mode as PipelineMode,
  stage: Number(r.stage) as Stage,
  status: r.status as RunStatus,
  trigger: r.trigger as Trigger,
  topicKey: String(r.topic_key),
  topicTitle: String(r.topic_title),
  slug: String(r.slug),
  parentId: r.parent_id == null ? null : Number(r.parent_id),
  startedAt: new Date(r.started_at as string).toISOString(),
  finishedAt: isoOrNull(r.finished_at),
  tokens: Number(r.tokens ?? 0),
  error: str(r.error),
  proposalThesis: str(r.proposal_thesis),
  proposalOutline: str(r.proposal_outline),
  approvedThesis: str(r.approved_thesis),
  approvedOutline: str(r.approved_outline),
  approvedAt: isoOrNull(r.approved_at),
  draftTitle: str(r.draft_title),
  draftPath: str(r.draft_path),
  draftMarkdown: str(r.draft_markdown),
  previewUrl: str(r.preview_url),
});
const iso = (d: Date) => d.toISOString();
const CLAIM_LOCK = "pipeline-runs:claim";

/** All SQL is parameterised. Times come from the caller. */
export function createRunStore(db: SqlClient, cap: number = MAX_RUNS_PER_WEEK): RunStore {
  let ready: Promise<void> | null = null;
  const init = () =>
    (ready ??= (async () => {
      for (const stmt of SCHEMA) await db.query(stmt);
    })().catch((err) => {
      ready = null;
      throw err;
    }));

  const get = async (id: number) => {
    const rows = await db.query(`SELECT ${COLS} FROM pipeline_runs WHERE id = $1`, [id]);
    return rows[0] ? row(rows[0]) : null;
  };

  return {
    async claim(req, now) {
      await init();
      const lease = iso(new Date(now.getTime() + LEASE_MS));
      // Stage 1 inserts the picked topic; stage 2 copies the newest approved stage-1 run of the mode that has no live
      // or finished stage 2. Either insert happens only under the weekly cap; ON CONFLICT DO NOTHING turns a
      // violated live-run index (busy, duplicate, topic used) into "no row".
      const insert =
        req.stage === 1
          ? {
              text: `INSERT INTO pipeline_runs (week, mode, stage, status, trigger, topic_key, topic_title, slug, started_at, lease_until)
                     SELECT $1::text, $2::text, 1, 'running', $3::text, $4::text, $5::text, $6::text, $7::timestamptz, $8::timestamptz
                     WHERE (SELECT count(*) FROM pipeline_runs WHERE week = $1::text) < $9::int
                     ON CONFLICT DO NOTHING RETURNING id`,
              params: [req.week, req.mode, req.trigger, req.topic?.key ?? "", req.topic?.title ?? "", req.topic?.slug ?? "", iso(now), lease, cap],
            }
          : {
              text: `INSERT INTO pipeline_runs (week, mode, stage, status, trigger, topic_key, topic_title, slug, parent_id, started_at, lease_until)
                     SELECT $1::text, p.mode, 2, 'running', $3::text, p.topic_key, p.topic_title, p.slug, p.id, $4::timestamptz, $5::timestamptz
                     FROM pipeline_runs p
                     WHERE p.stage = 1 AND p.mode = $2::text AND p.status = 'approved'
                       AND NOT EXISTS (SELECT 1 FROM pipeline_runs c WHERE c.parent_id = p.id AND c.status IN ('running', 'draft-ready'))
                       AND (SELECT count(*) FROM pipeline_runs WHERE week = $1::text) < $6::int
                     ORDER BY p.approved_at DESC LIMIT 1
                     ON CONFLICT DO NOTHING RETURNING id`,
              params: [req.week, req.mode, req.trigger, iso(now), lease, cap],
            };
      const results = await db.transaction([
        { text: `SELECT pg_advisory_xact_lock(hashtextextended($1::text, 0))`, params: [CLAIM_LOCK] },
        {
          text: `UPDATE pipeline_runs SET status = 'failed', error = 'lease-expired', finished_at = $1::timestamptz, lease_until = NULL
                 WHERE status = 'running' AND lease_until < $1::timestamptz`,
          params: [iso(now)],
        },
        insert,
        {
          text: `SELECT (SELECT count(*) FROM pipeline_runs WHERE week = $1::text)::int AS week_count,
                        EXISTS (SELECT 1 FROM pipeline_runs WHERE status = 'running') AS busy,
                        EXISTS (SELECT 1 FROM pipeline_runs WHERE stage = 1 AND week = $1::text AND mode = $2::text
                                AND status IN ('running', 'awaiting-approval', 'approved')) AS dup1,
                        EXISTS (SELECT 1 FROM pipeline_runs WHERE stage = 1 AND topic_key = $3::text
                                AND status IN ('running', 'awaiting-approval', 'approved')) AS topic_used`,
          params: [req.week, req.mode, req.topic?.key ?? ""],
        },
      ]);
      const id = results[2]?.[0]?.id;
      if (id != null) {
        const run = await get(Number(id));
        if (run) return { ok: true, run };
      }
      const d = results[3]?.[0] ?? {};
      // The order mirrors what a retry could change: wait for the running job, then the weekly cap, then the data.
      if (d.busy) return { ok: false, reason: "busy" };
      if (Number(d.week_count) >= cap) return { ok: false, reason: "cap" };
      if (req.stage === 2) return { ok: false, reason: "no-approved-outline" };
      if (d.dup1) return { ok: false, reason: "duplicate" };
      if (d.topic_used) return { ok: false, reason: "topic-used" };
      return { ok: false, reason: "duplicate" };
    },
    async heartbeat(id, tokens, now) {
      await init();
      const rows = await db.query(
        `UPDATE pipeline_runs SET lease_until = $2::timestamptz, tokens = GREATEST(tokens, $3::int)
         WHERE id = $1 AND status = 'running' AND lease_until >= $4::timestamptz RETURNING id`,
        [id, iso(new Date(now.getTime() + LEASE_MS)), Math.max(0, Math.floor(tokens)), iso(now)],
      );
      return rows.length > 0;
    },
    async finish(id, r, now) {
      await init();
      const allowed = r.status === "awaiting-approval" ? 1 : r.status === "draft-ready" ? 2 : r.status === "failed" || r.status === "over-budget" ? 0 : -1;
      if (allowed < 0) return null;
      const rows = await db.query(
        `UPDATE pipeline_runs SET status = $2::text, finished_at = $3::timestamptz, lease_until = NULL, tokens = GREATEST(tokens, $4::int),
           error = $5::text, proposal_thesis = $6::text, proposal_outline = $7::text,
           draft_title = $8::text, draft_path = $9::text, draft_markdown = $10::text, preview_url = $11::text
         WHERE id = $1 AND status = 'running' AND ($12::int = 0 OR stage = $12::int)
         RETURNING ${COLS}`,
        [
          id,
          r.status,
          iso(now),
          Math.max(0, Math.floor(r.tokens)),
          r.error ?? null,
          r.proposal?.thesis ?? null,
          r.proposal?.outline ?? null,
          r.draft?.title ?? null,
          r.draft?.path ?? null,
          r.draft?.markdown ?? null,
          r.draft?.previewUrl ?? null,
          allowed,
        ],
      );
      return rows[0] ? row(rows[0]) : null;
    },
    async approve(id, thesis, outline, now) {
      await init();
      const rows = await db.query(
        `UPDATE pipeline_runs SET status = 'approved', approved_thesis = $2::text, approved_outline = $3::text, approved_at = $4::timestamptz
         WHERE id = $1 AND stage = 1 AND status = 'awaiting-approval' RETURNING ${COLS}`,
        [id, thesis, outline, iso(now)],
      );
      return rows[0] ? row(rows[0]) : null;
    },
    async reject(id, now) {
      await init();
      const rows = await db.query(
        `UPDATE pipeline_runs SET status = 'rejected', approved_at = $2::timestamptz
         WHERE id = $1 AND stage = 1 AND status = 'awaiting-approval' RETURNING ${COLS}`,
        [id, iso(now)],
      );
      return rows[0] ? row(rows[0]) : null;
    },
    async get(id) {
      await init();
      return get(id);
    },
    async list(limit) {
      await init();
      const rows = await db.query(`SELECT ${COLS} FROM pipeline_runs ORDER BY id DESC LIMIT $1`, [Math.min(Math.max(1, limit), 200)]);
      return rows.map(row);
    },
    async byStatus(status) {
      await init();
      const rows = await db.query(`SELECT ${COLS} FROM pipeline_runs WHERE status = $1 ORDER BY id DESC LIMIT 50`, [status]);
      return rows.map(row);
    },
    async weekCount(week) {
      await init();
      const rows = await db.query(`SELECT count(*)::int AS n FROM pipeline_runs WHERE week = $1`, [week]);
      return Number(rows[0]?.n ?? 0);
    },
    async usedTopics() {
      await init();
      const rows = await db.query(
        `SELECT DISTINCT topic_key FROM pipeline_runs WHERE stage = 1 AND status IN ('running', 'awaiting-approval', 'approved')`,
      );
      return rows.map((r) => String(r.topic_key));
    },
  };
}

const g = globalThis as unknown as { __runStore?: Promise<RunStore> };

function uncached(make: () => Promise<RunStore>): Promise<RunStore> {
  return make().catch((err) => {
    g.__runStore = undefined;
    throw err;
  });
}

/** The run table for this deployment, or null without a database. PGlite only with the stub; Neon with DATABASE_URL. */
export function getRunStore(): Promise<RunStore | null> {
  if (isStubEnabled()) {
    return (g.__runStore ??= uncached(async () => {
      const { createPgliteClient } = await import("../comments/pglite");
      return createRunStore(await createPgliteClient());
    }));
  }
  if (process.env.DATABASE_URL) {
    return (g.__runStore ??= uncached(async () => {
      const { createNeonClient } = await import("../comments/neon");
      return createRunStore(await createNeonClient(process.env.DATABASE_URL as string));
    }));
  }
  return Promise.resolve(null);
}
