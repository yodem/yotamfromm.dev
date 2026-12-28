import { randomUUID } from "node:crypto";
import { isStubEnabled } from "../config";
import type { SqlClient } from "../comments/store";
import { DIGEST_LEASE_MS } from "./config";

export type SubscriberStatus = "pending" | "active" | "unsubscribed";

export interface Subscriber {
  id: number;
  email: string;
  status: SubscriberStatus;
  paused: boolean;
}

export type ConfirmResult = { ok: true; subscriberId: number } | { ok: false; reason: "used" | "expired" | "unknown" };

export interface DigestRun {
  week: string;
  itemSlugs: string[];
  recipients: number | null;
  sent: number | null;
  /** True once every recipient was delivered (or there were none). An unfinished run can be resumed. */
  finished: boolean;
}

/**
 * "started": this caller holds the week's lease, identified by `lease` (a fresh random id). Every later write of that
 * run (checkpoint, release, finish) must present it, so a run whose lease lapsed and was taken over can no longer touch
 * the newer claim. Otherwise the week is done, or another run holds a live lease.
 */
export type DigestBegin = { status: "started"; lease: string } | { status: "already-sent" | "in-progress" };

export interface SubscriberStore {
  /** Adds the address as pending, or returns the existing row. An unsubscribed address goes back to pending. */
  upsertPending(email: string): Promise<Subscriber>;
  get(id: number): Promise<Subscriber | null>;
  /** Stores a confirmation token (links mailed before single opt-in still work; nothing issues new ones now). */
  issueConfirmToken(subscriberId: number, tokenHash: string, expiresAt: Date): Promise<void>;
  /**
   * Single opt-in: inserts a NEW address as active, or moves a plain pending row to active (confirmed_at = now), in one
   * transaction under the address's lock. `becameActive` is true only when this call changed the row (the caller then
   * sends the welcome mail); an already-active row (paused or not) is returned as is. Someone who unsubscribed is never
   * re-activated by a form submit: the row is left alone and `wasUnsubscribed` is true (also for a row that is pending
   * only because of an earlier rejoin request, i.e. unsubscribed_at is set). Only a click on a rejoin link brings them back.
   */
  activate(email: string): Promise<{ subscriber: Subscriber; becameActive: boolean; wasUnsubscribed: boolean }>;
  /**
   * Rejoin request for an address that unsubscribed: in one transaction under the subscriber's lock, if the row is
   * unsubscribed (or pending from an earlier rejoin) and no token was created for it since `since`, stores the token
   * and sets the row 'pending' (so the confirm click, which activates only pending rows, brings it back). "capped":
   * a token was issued within the window. "not-unsubscribed": nothing to rejoin (unknown or active address).
   */
  issueRejoinToken(
    email: string,
    tokenHash: string,
    expiresAt: Date,
    since: Date,
  ): Promise<{ result: "issued"; subscriber: Subscriber } | { result: "capped" | "not-unsubscribed" }>;
  /** Moves the next `limit` (by id) plain pending subscribers to active (confirmed_at = now) and returns them. Paused rows and rejoin requests (unsubscribed_at set) are untouched. */
  activatePendingBatch(limit: number): Promise<{ id: number; email: string }[]>;
  /** How many pending rows activatePendingBatch could still activate (plain pending: not rejoin-pending, not paused). */
  countActivatable(): Promise<number>;
  /**
   * Spends the token, activates its subscriber and spends that subscriber's other outstanding tokens, in one
   * transaction under the subscriber's lock (the same lock unsubscribe takes): a replayed or expired token fails,
   * and only a subscriber still 'pending' is activated (a token issued in a race with unsubscribe never re-activates).
   */
  consumeConfirmToken(tokenHash: string, now: Date): Promise<ConfirmResult>;
  /** Idempotent. False only when the id is unknown. Status and token invalidation commit together or not at all. */
  unsubscribe(id: number): Promise<boolean>;
  setSubscriberPaused(id: number, paused: boolean): Promise<boolean>;
  /** Confirmed and not paused. */
  listRecipients(): Promise<{ id: number; email: string }[]>;
  counts(): Promise<{ pending: number; active: number; unsubscribed: number; paused: number }>;
  /** Newsletter-wide pause (admin panel): no digest goes out while it is on. */
  isPaused(): Promise<boolean>;
  setPaused(paused: boolean): Promise<void>;
  /**
   * Takes the week's lease (until now + DIGEST_LEASE_MS) in one statement: "started" for exactly one caller while
   * the run is unfinished and no live lease exists. A released or lapsed lease (a failed or crashed run) can be
   * taken again, so a retry resumes the week instead of finding it burnt.
   */
  beginDigestRun(week: string, itemSlugs: string[], now: Date): Promise<DigestBegin>;
  /** Drops the lease of an unfinished run so the next retry may start at once. A no-op unless `lease` is still the week's current lease. */
  releaseDigestRun(week: string, lease: string): Promise<void>;
  /** Delivery checkpoint: this subscriber has the week's digest. Idempotent. A no-op unless `lease` is still the week's current lease. */
  markDelivered(week: string, subscriberId: number, at: Date, lease: string): Promise<void>;
  /** Subscribers already holding the week's digest (checkpoints of earlier attempts). */
  deliveredIds(week: string): Promise<number[]>;
  /** Marks the run finished; no later run in that week sends anything. A no-op unless `lease` is still the week's current lease. */
  finishDigestRun(week: string, recipients: number, sent: number, lease: string, at?: Date): Promise<void>;
  getDigestRun(week: string): Promise<DigestRun | null>;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS subscribers (
     id SERIAL PRIMARY KEY,
     email TEXT NOT NULL UNIQUE,
     status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'unsubscribed')),
     paused BOOLEAN NOT NULL DEFAULT false,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     confirmed_at TIMESTAMPTZ,
     unsubscribed_at TIMESTAMPTZ
   )`,
  `CREATE TABLE IF NOT EXISTS subscriber_tokens (
     token_hash TEXT PRIMARY KEY,
     subscriber_id INTEGER NOT NULL REFERENCES subscribers (id) ON DELETE CASCADE,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     expires_at TIMESTAMPTZ NOT NULL,
     used_at TIMESTAMPTZ
   )`,
  `CREATE INDEX IF NOT EXISTS subscriber_tokens_sub_idx ON subscriber_tokens (subscriber_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS digest_runs (
     week TEXT PRIMARY KEY,
     item_slugs TEXT NOT NULL,
     recipients INTEGER,
     sent INTEGER,
     started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     finished_at TIMESTAMPTZ,
     lease_until TIMESTAMPTZ,
     lease_id TEXT
   )`,
  // Tables created before the resumable runs (2026-10-23) lack the lease column; before the lease generation, lease_id.
  `ALTER TABLE digest_runs ADD COLUMN IF NOT EXISTS lease_until TIMESTAMPTZ`,
  `ALTER TABLE digest_runs ADD COLUMN IF NOT EXISTS lease_id TEXT`,
  `CREATE TABLE IF NOT EXISTS digest_deliveries (
     week TEXT NOT NULL,
     subscriber_id INTEGER NOT NULL REFERENCES subscribers (id) ON DELETE CASCADE,
     delivered_at TIMESTAMPTZ NOT NULL,
     PRIMARY KEY (week, subscriber_id)
   )`,
  `CREATE TABLE IF NOT EXISTS newsletter_settings (
     id INTEGER PRIMARY KEY CHECK (id = 1),
     paused BOOLEAN NOT NULL DEFAULT false
   )`,
];

const SUB_COLS = "id, email, status, paused";
const sub = (r: Record<string, unknown>): Subscriber => ({
  id: Number(r.id),
  email: String(r.email),
  status: r.status as SubscriberStatus,
  paused: Boolean(r.paused),
});
const iso = (d: Date) => d.toISOString();
/** Advisory-lock namespace for one subscriber: issuing, confirming and unsubscribing all take it first. */
const SUB_LOCK = "nl-sub:";
const subLockKey = (id: number) => `${SUB_LOCK}${id}`;
/** All SQL is parameterised; nothing from a request is ever concatenated into a statement. Times come from the caller. */
export function createSubscriberStore(db: SqlClient): SubscriberStore {
  let ready: Promise<void> | null = null;
  const init = () =>
    (ready ??= (async () => {
      for (const stmt of SCHEMA) await db.query(stmt);
    })().catch((err) => {
      ready = null; // a transient failure must not poison the store
      throw err;
    }));

  return {
    async upsertPending(email) {
      await init();
      const rows = await db.query(
        `INSERT INTO subscribers (email) VALUES ($1)
         ON CONFLICT (email) DO UPDATE SET
           status = CASE WHEN subscribers.status = 'unsubscribed' THEN 'pending' ELSE subscribers.status END
         RETURNING ${SUB_COLS}`,
        [email.trim().toLowerCase()],
      );
      return sub(rows[0]);
    },
    async get(id) {
      await init();
      const rows = await db.query(`SELECT ${SUB_COLS} FROM subscribers WHERE id = $1`, [id]);
      return rows[0] ? sub(rows[0]) : null;
    },
    async issueConfirmToken(subscriberId, tokenHash, expiresAt) {
      await init();
      await db.query(`INSERT INTO subscriber_tokens (token_hash, subscriber_id, expires_at) VALUES ($1, $2, $3::timestamptz)`, [
        tokenHash,
        subscriberId,
        iso(expiresAt),
      ]);
    },
    async activate(email) {
      await init();
      const addr = email.trim().toLowerCase();
      // One transaction: the address lock serialises two simultaneous sign-ups of one address (so exactly one sees the
      // change), then one upsert moves the row to active. The ON CONFLICT row lock also queues behind an unsubscribe
      // or confirm in flight on that subscriber. A row that was already active matches no WHERE and returns nothing,
      // so the final select reads it back with becameActive false.
      const results = await db.transaction([
        { text: `SELECT pg_advisory_xact_lock(hashtextextended($1::text, 0))`, params: [`nl-addr:${addr}`] },
        {
          text: `INSERT INTO subscribers (email, status, confirmed_at) VALUES ($1, 'active', now())
                 ON CONFLICT (email) DO UPDATE SET status = 'active', confirmed_at = now()
                 WHERE subscribers.status = 'pending' AND subscribers.unsubscribed_at IS NULL
                 RETURNING ${SUB_COLS}`,
          params: [addr],
        },
        {
          text: `SELECT ${SUB_COLS}, (status = 'unsubscribed' OR (status = 'pending' AND unsubscribed_at IS NOT NULL)) AS rejoin
                 FROM subscribers WHERE email = $1`,
          params: [addr],
        },
      ]);
      const changed = results[1]?.[0];
      return {
        subscriber: sub(changed ?? results[2][0]),
        becameActive: Boolean(changed),
        wasUnsubscribed: !changed && Boolean(results[2][0].rejoin),
      };
    },
    async issueRejoinToken(email, tokenHash, expiresAt, since) {
      await init();
      const addr = email.trim().toLowerCase();
      // The subscriber lock (the one unsubscribe and confirm take) serialises two rejoin requests for one address, so the
      // 24h cap check and the token insert cannot both pass. The status flip to 'pending' is in the same statement as the
      // token, so a token never exists without it. unsubscribed_at stays set: form submits and activate-pending skip it.
      const results = await db.transaction([
        {
          text: `SELECT pg_advisory_xact_lock(hashtextextended($2::text || id::text, 0)) FROM subscribers WHERE email = $1`,
          params: [addr, SUB_LOCK],
        },
        {
          text: `WITH s AS (
                   SELECT id FROM subscribers
                   WHERE email = $1 AND unsubscribed_at IS NOT NULL AND status IN ('unsubscribed', 'pending')
                 ), ok AS (
                   SELECT id FROM s WHERE NOT EXISTS (
                     SELECT 1 FROM subscriber_tokens t WHERE t.subscriber_id = s.id AND t.created_at > $4::timestamptz
                   )
                 ), tok AS (
                   INSERT INTO subscriber_tokens (token_hash, subscriber_id, expires_at)
                   SELECT $2, id, $3::timestamptz FROM ok RETURNING subscriber_id
                 ), upd AS (
                   UPDATE subscribers SET status = 'pending' FROM tok WHERE subscribers.id = tok.subscriber_id
                   RETURNING subscribers.id, subscribers.email, subscribers.status, subscribers.paused
                 )
                 SELECT id, email, status, paused, (SELECT count(*) FROM s) AS found FROM upd
                 UNION ALL
                 SELECT NULL, NULL, NULL, NULL, (SELECT count(*) FROM s) WHERE NOT EXISTS (SELECT 1 FROM upd)`,
          params: [addr, tokenHash, iso(expiresAt), iso(since)],
        },
      ]);
      const r = results[1]?.[0];
      if (!r) return { result: "not-unsubscribed" };
      if (r.id == null) return { result: Number(r.found) > 0 ? "capped" : "not-unsubscribed" };
      return { result: "issued", subscriber: sub(r) };
    },
    async activatePendingBatch(limit) {
      await init();
      const n = Math.max(0, Math.trunc(limit) || 0);
      const rows = await db.query(
        `UPDATE subscribers SET status = 'active', confirmed_at = now(), unsubscribed_at = NULL
         WHERE id IN (SELECT id FROM subscribers WHERE status = 'pending' AND unsubscribed_at IS NULL AND NOT paused ORDER BY id LIMIT $1)
           AND status = 'pending' AND unsubscribed_at IS NULL AND NOT paused RETURNING id, email`,
        [n],
      );
      return rows.map((r) => ({ id: Number(r.id), email: String(r.email) })).sort((x, y) => x.id - y.id);
    },
    async countActivatable() {
      await init();
      const rows = await db.query(`SELECT count(*)::int AS n FROM subscribers WHERE status = 'pending' AND unsubscribed_at IS NULL AND NOT paused`);
      return Number(rows[0]?.n ?? 0);
    },
    async consumeConfirmToken(tokenHash, now) {
      await init();
      // One transaction under the subscriber's lock (taken first, as unsubscribe does, so the two never deadlock and
      // never interleave): spend the token only if unused and unexpired, activate its subscriber, and spend the
      // subscriber's other outstanding links. A concurrent second use waits, re-checks used_at, and matches nothing.
      // Only a 'pending' subscriber is activated: a token that slipped out in a race with unsubscribe (or reached an
      // already-active address) is left unspent and answers "used", so it can never re-activate an unsubscribed row.
      const results = await db.transaction([
        {
          text: `SELECT pg_advisory_xact_lock(hashtextextended($2::text || subscriber_id::text, 0))
                 FROM subscriber_tokens WHERE token_hash = $1`,
          params: [tokenHash, SUB_LOCK],
        },
        {
          text: `WITH t AS (
                   UPDATE subscriber_tokens SET used_at = $2::timestamptz
                   WHERE token_hash = $1 AND used_at IS NULL AND expires_at > $2::timestamptz
                     AND EXISTS (SELECT 1 FROM subscribers p WHERE p.id = subscriber_tokens.subscriber_id AND p.status = 'pending')
                   RETURNING subscriber_id
                 ), s AS (
                   UPDATE subscribers SET status = 'active', confirmed_at = $2::timestamptz, unsubscribed_at = NULL
                   FROM t WHERE subscribers.id = t.subscriber_id AND subscribers.status = 'pending'
                   RETURNING subscribers.id
                 ), others AS (
                   UPDATE subscriber_tokens SET used_at = $2::timestamptz
                   WHERE subscriber_id IN (SELECT id FROM s) AND token_hash <> $1 AND used_at IS NULL
                 )
                 SELECT id FROM s`,
          params: [tokenHash, iso(now)],
        },
        {
          text: `SELECT t.used_at, s.status FROM subscriber_tokens t JOIN subscribers s ON s.id = t.subscriber_id WHERE t.token_hash = $1`,
          params: [tokenHash],
        },
      ]);
      const activated = results[1]?.[0];
      if (activated) return { ok: true, subscriberId: Number(activated.id) };
      const t = results[2]?.[0];
      if (!t) return { ok: false, reason: "unknown" };
      return { ok: false, reason: t.used_at != null || t.status !== "pending" ? "used" : "expired" };
    },
    async unsubscribe(id) {
      await init();
      // One transaction under the subscriber's lock: the status change and the invalidation of every outstanding
      // confirmation link commit together, so an old link can never re-activate an unsubscribed address.
      const results = await db.transaction([
        { text: `SELECT pg_advisory_xact_lock(hashtextextended($1::text, 0))`, params: [subLockKey(id)] },
        {
          text: `UPDATE subscribers SET status = 'unsubscribed', unsubscribed_at = COALESCE(unsubscribed_at, now())
                 WHERE id = $1 RETURNING id`,
          params: [id],
        },
        { text: `UPDATE subscriber_tokens SET used_at = now() WHERE subscriber_id = $1 AND used_at IS NULL`, params: [id] },
      ]);
      return Boolean(results[1]?.[0]);
    },
    async setSubscriberPaused(id, paused) {
      await init();
      const rows = await db.query(`UPDATE subscribers SET paused = $2 WHERE id = $1 RETURNING id`, [id, paused]);
      return rows.length > 0;
    },
    async listRecipients() {
      await init();
      const rows = await db.query(`SELECT id, email FROM subscribers WHERE status = 'active' AND NOT paused ORDER BY id`);
      return rows.map((r) => ({ id: Number(r.id), email: String(r.email) }));
    },
    async counts() {
      await init();
      const rows = await db.query(
        `SELECT
           count(*) FILTER (WHERE status = 'pending')::int AS pending,
           count(*) FILTER (WHERE status = 'active' AND NOT paused)::int AS active,
           count(*) FILTER (WHERE status = 'unsubscribed')::int AS unsubscribed,
           count(*) FILTER (WHERE status = 'active' AND paused)::int AS paused
         FROM subscribers`,
      );
      const r = rows[0] ?? {};
      return { pending: Number(r.pending ?? 0), active: Number(r.active ?? 0), unsubscribed: Number(r.unsubscribed ?? 0), paused: Number(r.paused ?? 0) };
    },
    async isPaused() {
      await init();
      const rows = await db.query(`SELECT paused FROM newsletter_settings WHERE id = 1`);
      return Boolean(rows[0]?.paused);
    },
    async setPaused(paused) {
      await init();
      await db.query(
        `INSERT INTO newsletter_settings (id, paused) VALUES (1, $1) ON CONFLICT (id) DO UPDATE SET paused = EXCLUDED.paused`,
        [paused],
      );
    },
    async beginDigestRun(week, itemSlugs, now) {
      await init();
      const lease = randomUUID();
      // One statement: ON CONFLICT DO UPDATE locks the row, so of two concurrent callers the second re-evaluates the
      // WHERE against the first one's fresh lease and gets no row back. A week stored as finished with nothing sent
      // (an older run that reached nobody) is reset to a fresh claim; a week finished with sent > 0 stays closed.
      const rows = await db.query(
        `INSERT INTO digest_runs (week, item_slugs, started_at, lease_until, lease_id) VALUES ($1, $2, $3::timestamptz, $4::timestamptz, $5)
         ON CONFLICT (week) DO UPDATE SET lease_until = EXCLUDED.lease_until, lease_id = EXCLUDED.lease_id, item_slugs = EXCLUDED.item_slugs,
           started_at = CASE WHEN digest_runs.finished_at IS NULL THEN digest_runs.started_at ELSE EXCLUDED.started_at END,
           finished_at = NULL, recipients = NULL, sent = NULL
         WHERE (digest_runs.finished_at IS NULL
                AND (digest_runs.lease_until IS NULL OR digest_runs.lease_until < $3::timestamptz))
            OR (digest_runs.finished_at IS NOT NULL AND COALESCE(digest_runs.sent, 0) = 0)
         RETURNING week`,
        [week, JSON.stringify(itemSlugs), iso(now), iso(new Date(now.getTime() + DIGEST_LEASE_MS)), lease],
      );
      if (rows.length > 0) return { status: "started", lease };
      const cur = await db.query(`SELECT finished_at FROM digest_runs WHERE week = $1`, [week]);
      return { status: cur[0]?.finished_at != null ? "already-sent" : "in-progress" };
    },
    async releaseDigestRun(week, lease) {
      await init();
      await db.query(`UPDATE digest_runs SET lease_until = NULL WHERE week = $1 AND finished_at IS NULL AND lease_id = $2`, [week, lease]);
    },
    async markDelivered(week, subscriberId, at, lease) {
      await init();
      // Only the current lease holder checkpoints: a run whose lease was taken over writes nothing.
      await db.query(
        `INSERT INTO digest_deliveries (week, subscriber_id, delivered_at)
         SELECT $1, $2, $3::timestamptz WHERE EXISTS (SELECT 1 FROM digest_runs WHERE week = $1 AND finished_at IS NULL AND lease_id = $4)
         ON CONFLICT (week, subscriber_id) DO NOTHING`,
        [week, subscriberId, iso(at), lease],
      );
    },
    async deliveredIds(week) {
      await init();
      const rows = await db.query(`SELECT subscriber_id FROM digest_deliveries WHERE week = $1 ORDER BY subscriber_id`, [week]);
      return rows.map((r) => Number(r.subscriber_id));
    },
    async finishDigestRun(week, recipients, sent, lease, at = new Date()) {
      await init();
      await db.query(
        `UPDATE digest_runs SET recipients = $2, sent = $3, finished_at = $4::timestamptz, lease_until = NULL
         WHERE week = $1 AND finished_at IS NULL AND lease_id = $5`,
        [week, recipients, sent, iso(at), lease],
      );
    },
    async getDigestRun(week) {
      await init();
      const rows = await db.query(`SELECT week, item_slugs, recipients, sent, finished_at FROM digest_runs WHERE week = $1`, [week]);
      const r = rows[0];
      if (!r) return null;
      return {
        week: String(r.week),
        itemSlugs: JSON.parse(String(r.item_slugs)) as string[],
        recipients: r.recipients == null ? null : Number(r.recipients),
        sent: r.sent == null ? null : Number(r.sent),
        finished: r.finished_at != null,
      };
    },
  };
}

const g = globalThis as unknown as { __newsletterStore?: Promise<SubscriberStore> };

function uncached(make: () => Promise<SubscriberStore>): Promise<SubscriberStore> {
  return make().catch((err) => {
    g.__newsletterStore = undefined; // a failed setup is retried by the next request
    throw err;
  });
}

/**
 * The subscriber store for this deployment, or null when the newsletter has no database.
 * PGlite only when the stub is enabled (E2E_STUB=1 and not on Vercel); Neon when DATABASE_URL is set.
 */
export function getNewsletterStore(): Promise<SubscriberStore | null> {
  if (isStubEnabled()) {
    return (g.__newsletterStore ??= uncached(async () => {
      const { createPgliteClient } = await import("../comments/pglite");
      return createSubscriberStore(await createPgliteClient());
    }));
  }
  if (process.env.DATABASE_URL) {
    return (g.__newsletterStore ??= uncached(async () => {
      const { createNeonClient } = await import("../comments/neon");
      return createSubscriberStore(await createNeonClient(process.env.DATABASE_URL as string));
    }));
  }
  return Promise.resolve(null);
}
