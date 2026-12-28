import { isStubEnabled } from "../config";
import { randomBytes } from "node:crypto";
import { checkRateLimit } from "./ratelimit";

const newNonce = () => randomBytes(18).toString("base64url");

export interface StoredComment {
  id: number;
  /** v3 mode the item lives in ("philosopher" or "together"). Comments are keyed by mode + slug. */
  mode: string;
  postSlug: string;
  /** The comment this one sits under (null for a top-level comment). Nesting is shown to depth 4 only. */
  parentId: number | null;
  /** The comment actually answered. Differs from parentId when a reply to a depth-4 comment was flattened. */
  replyToId: number | null;
  authorName: string;
  authorId: string;
  body: string;
  status: "visible" | "removed" | "deleted";
  /** Posted from the admin session (the site's author), decided once at insert. */
  isAuthor: boolean;
  removedReason: string | null;
  /** Audit of an admin removal: the admin's session uid and when. Null for v1 rows and for visible comments. */
  removedBy: string | null;
  removedAt: string | null; // ISO
  createdAt: string; // ISO
}

export interface NewComment {
  /** Defaults to "philosopher" (every v1 comment was on a philosopher post). */
  mode?: string;
  postSlug: string;
  authorName: string;
  authorId: string;
  body: string;
  ipHash: string;
  /** Optional reader email. Stored only: never selected into a StoredComment, so no API can return it. */
  authorEmail?: string | null;
  /** Both come from planReply (thread.ts), never straight from a request. */
  parentId?: number | null;
  replyToId?: number | null;
  /** Set from the admin session at insert. */
  isAuthor?: boolean;
  /** The reader ticked "mail me when someone replies". Only meaningful with authorEmail. It stores a nonce; mail needs this comment's own confirmation. */
  notifyReplies?: boolean;
}

/** What the reply-mail flow may read about a comment: never exposed by any API. */
export interface NotifyTarget {
  authorId: string;
  status: StoredComment["status"];
  notifyReplies: boolean;
  email: string | null;
  /** Secret random value the comment's confirm token is bound to; null when the comment never opted in or was stopped. Never exposed by any API. */
  notifyNonce: string | null;
}

export interface RateLimitRule {
  max: number;
  windowMs: number;
}

export type AddResult =
  | { ok: true; comment: StoredComment }
  | { ok: false; retryAfterSeconds: number }
  /** The comment being answered was removed (or never existed on this item) by the time the insert ran. Nothing inserted. */
  | { ok: false; targetRemoved: true };

export interface CommentStore {
  add(input: NewComment): Promise<StoredComment>;
  /**
   * Rate-limit admission and insertion as ONE atomic step, safe across server instances: the author and IP-hash
   * buckets are locked (always author first, then IP) inside a database transaction, and the insert itself only
   * happens when both buckets are still under `rule.max` within `rule.windowMs`. A reply (`replyToId`) also locks its
   * target row in the same transaction and is refused with `targetRemoved` unless the target is still visible on this item.
   */
  addIfAllowed(input: NewComment, rule: RateLimitRule): Promise<AddResult>;
  listVisible(mode: string, postSlug: string): Promise<StoredComment[]>;
  /**
   * The oldest 1000 VISIBLE comments of this item plus the removed or deleted ancestors they hang under (so a visible
   * reply keeps its placeholder), oldest first. Removed rows never count toward the cap (the thread rules in thread.ts
   * decide what a reader sees).
   */
  listAll(mode: string, postSlug: string): Promise<StoredComment[]>;
  findById(id: number): Promise<StoredComment | null>;
  /** The opt-in and address of one comment, for reply mail and for the confirm and stop links. */
  notifyTarget(id: number): Promise<NotifyTarget | null>;
  /** Turns reply mail on for this comment only when `nonce` is its current notify nonce. False otherwise. */
  confirmNotify(commentId: number, nonce: string): Promise<boolean>;
  /** Claims one confirm-mail slot for this address: count and insert are one locked transaction. The reservation id, or null when capped. */
  reserveConfirmSend(addrHash: string, rule: RateLimitRule): Promise<number | null>;
  /** Gives a reservation back (the mail was not sent), so a failure does not count toward the daily cap. */
  releaseConfirmSend(reservationId: number): Promise<void>;
  /** "Stop for this comment": mail off and the nonce rotated, so an old confirm token is dead. False when the id is unknown. */
  stopOne(commentId: number): Promise<boolean>;
  /** "Stop all": every comment with that comment's address stops mailing and gets a fresh nonce (address matched server-side). */
  stopAll(commentId: number): Promise<boolean>;
  listRecent(limit: number): Promise<StoredComment[]>;
  /** Admin soft delete of ONE comment, with a reason and an audit (who, when). False when unknown or already not visible. */
  remove(id: number, reason: string, removedBy?: string): Promise<boolean>;
  /** A reader deletes their own comment (soft). False when it is not theirs. */
  deleteOwn(id: number, authorId: string): Promise<boolean>;
  /** How many of this reader's comments an admin removed (2 means blocked). */
  removedCount(authorId: string): Promise<number>;
  /** Creation times (ms) of recent comments by this author or from this IP hash, any status, for rate limiting. */
  recentTimes(by: { authorId?: string; ipHash?: string }, sinceMs: number): Promise<number[]>;
}

/** Minimal SQL client shared by PGlite (local stand-in) and Neon (production). */
export interface SqlClient {
  query(text: string, params?: unknown[]): Promise<Record<string, unknown>[]>;
  /** The statements run, in order, in one transaction; resolves to each statement's rows. All or nothing. */
  transaction(statements: { text: string; params?: unknown[] }[]): Promise<Record<string, unknown>[][]>;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS comments (
     id SERIAL PRIMARY KEY,
     post_slug TEXT NOT NULL,
     author_name TEXT NOT NULL,
     author_id TEXT NOT NULL,
     body TEXT NOT NULL,
     status TEXT NOT NULL DEFAULT 'visible',
     removed_reason TEXT,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
     ip_hash TEXT
   )`,
  `CREATE INDEX IF NOT EXISTS comments_post_idx ON comments (post_slug, status, created_at)`,
  // v3 migration (idempotent): CREATE TABLE IF NOT EXISTS never adds columns to an existing v1 table.
  `ALTER TABLE comments ADD COLUMN IF NOT EXISTS mode TEXT NOT NULL DEFAULT 'philosopher'`,
  `ALTER TABLE comments ADD COLUMN IF NOT EXISTS author_email TEXT`,
  `ALTER TABLE comments ADD COLUMN IF NOT EXISTS removed_by TEXT`,
  `ALTER TABLE comments ADD COLUMN IF NOT EXISTS removed_at TIMESTAMPTZ`,
  `CREATE INDEX IF NOT EXISTS comments_mode_post_idx ON comments (mode, post_slug, status, created_at)`,
  `CREATE INDEX IF NOT EXISTS comments_author_idx ON comments (author_id, created_at)`,
  `CREATE INDEX IF NOT EXISTS comments_ip_idx ON comments (ip_hash, created_at)`,
  // R3 migration (idempotent, one statement): the middle mode was renamed "between" → "together".
  `UPDATE comments SET mode = 'together' WHERE mode = 'between'`,
  // Threads (additive, idempotent; existing rows keep parent_id NULL = top level).
  `ALTER TABLE comments ADD COLUMN IF NOT EXISTS parent_id INTEGER REFERENCES comments(id)`,
  `ALTER TABLE comments ADD COLUMN IF NOT EXISTS reply_to_id INTEGER REFERENCES comments(id)`,
  `ALTER TABLE comments ADD COLUMN IF NOT EXISTS is_author BOOLEAN NOT NULL DEFAULT false`,
  `ALTER TABLE comments ADD COLUMN IF NOT EXISTS notify_replies BOOLEAN NOT NULL DEFAULT false`,
  `CREATE INDEX IF NOT EXISTS comments_parent_idx ON comments (parent_id)`,
  `CREATE INDEX IF NOT EXISTS comments_reply_to_idx ON comments (reply_to_id)`,
  // Per-subscription double opt-in: the comment's confirm token is bound to this nonce; stop rotates it.
  `ALTER TABLE comments ADD COLUMN IF NOT EXISTS notify_nonce TEXT`,
  // Legacy, no longer read or written (an address-level confirmation let anyone opt a confirmed address in). Left in place.
  `CREATE TABLE IF NOT EXISTS comment_confirmed_addresses (
     addr_hash TEXT PRIMARY KEY,
     confirmed_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  // One row per confirm mail sent, for the per-address daily cap.
  `CREATE TABLE IF NOT EXISTS comment_confirm_sends (
     id SERIAL PRIMARY KEY,
     addr_hash TEXT NOT NULL,
     sent_at TIMESTAMPTZ NOT NULL DEFAULT now()
   )`,
  `CREATE INDEX IF NOT EXISTS comment_confirm_sends_idx ON comment_confirm_sends (addr_hash, sent_at)`,
];

// author_email and notify_replies are deliberately absent: written on insert, read back only by notifyTarget.
const COLS =
  "id, mode, post_slug, parent_id, reply_to_id, author_name, author_id, body, status, is_author, removed_reason, removed_by, removed_at, created_at";

const nonceFor = (c: NewComment) => (c.notifyReplies && c.authorEmail ? newNonce() : null);

const isoOf = (v: unknown): string => (v instanceof Date ? v.toISOString() : new Date(String(v)).toISOString());

function row(r: Record<string, unknown>): StoredComment {
  const created = isoOf(r.created_at);
  return {
    id: Number(r.id),
    mode: String(r.mode ?? "philosopher"),
    postSlug: String(r.post_slug),
    parentId: r.parent_id == null ? null : Number(r.parent_id),
    replyToId: r.reply_to_id == null ? null : Number(r.reply_to_id),
    authorName: String(r.author_name),
    authorId: String(r.author_id),
    body: String(r.body),
    status: r.status as StoredComment["status"],
    isAuthor: Boolean(r.is_author),
    removedReason: r.removed_reason == null ? null : String(r.removed_reason),
    removedBy: r.removed_by == null ? null : String(r.removed_by),
    removedAt: r.removed_at == null ? null : isoOf(r.removed_at),
    createdAt: created,
  };
}

/** All SQL is parameterised; nothing from a request is ever concatenated into a statement. */
export function createSqlStore(db: SqlClient): CommentStore {
  let ready: Promise<void> | null = null;
  const init = () =>
    (ready ??= (async () => {
      for (const stmt of SCHEMA) await db.query(stmt);
    })().catch((err) => {
      ready = null; // a transient failure must not poison the store: the next request retries the schema
      throw err;
    }));

  return {
    async add(c) {
      await init();
      // Spec 8: the IP hash is for rate limiting only and is deleted after 30 days.
      await db.query(`UPDATE comments SET ip_hash = NULL WHERE ip_hash IS NOT NULL AND created_at < now() - interval '30 days'`);
      const rows = await db.query(
        `INSERT INTO comments (post_slug, author_name, author_id, body, ip_hash, mode, author_email, parent_id, reply_to_id, is_author, notify_replies, notify_nonce)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, false, $11) RETURNING ${COLS}`,
        [c.postSlug, c.authorName, c.authorId, c.body, c.ipHash, c.mode ?? "philosopher", c.authorEmail ?? null, c.parentId ?? null, c.replyToId ?? null, c.isAuthor ?? false, nonceFor(c)],
      );
      return row(rows[0]);
    },
    async addIfAllowed(c, rule) {
      await init();
      // Spec 8: the IP hash is for rate limiting only and is deleted after 30 days.
      await db.query(`UPDATE comments SET ip_hash = NULL WHERE ip_hash IS NOT NULL AND created_at < now() - interval '30 days'`);
      // One transaction: take the two bucket locks in a fixed order (author, then IP), then insert only if both
      // buckets are under the limit. The lock statements come first and the insert is a separate statement, so in
      // READ COMMITTED the insert's snapshot is taken after every earlier holder of the same lock has committed.
      // Neon's HTTP driver runs the array as one non-interactive transaction:
      // https://neon.com/docs/serverless/serverless-driver#issue-multiple-queries-with-the-transaction-function
      const window = `created_at > now() - ($6::int * interval '1 millisecond')`;
      const results = await db.transaction([
        { text: `SELECT pg_advisory_xact_lock(hashtextextended($1::text, 0))`, params: [`comment-rl:author:${c.authorId}`] },
        { text: `SELECT pg_advisory_xact_lock(hashtextextended($1::text, 0))`, params: [`comment-rl:ip:${c.ipHash}`] },
        // A reply locks the comment it answers (a concurrent remove waits for this transaction) and only proceeds while
        // it is still visible on this item. With no replyToId this selects nothing and the insert below ignores it.
        {
          text: `SELECT id FROM comments WHERE id = $1::int AND status = 'visible' AND mode = $2::text AND post_slug = $3::text FOR UPDATE`,
          params: [c.replyToId ?? null, c.mode ?? "philosopher", c.postSlug],
        },
        {
          text: `INSERT INTO comments (post_slug, author_name, author_id, body, ip_hash, mode, author_email, parent_id, reply_to_id, is_author, notify_replies, notify_nonce)
                 SELECT $1::text, $2::text, $3::text, $4::text, $5::text, $8::text, $9::text, $10::int, $11::int, $12::bool, false, $13::text
                 WHERE ($11::int IS NULL OR EXISTS (SELECT 1 FROM comments WHERE id = $11::int AND status = 'visible' AND mode = $8::text AND post_slug = $1::text))
                   AND (SELECT count(*) FROM comments WHERE author_id = $3::text AND ${window}) < $7::int
                   AND (SELECT count(*) FROM comments WHERE ip_hash = $5::text AND ${window}) < $7::int
                 RETURNING ${COLS}`,
          params: [
            c.postSlug, c.authorName, c.authorId, c.body, c.ipHash, rule.windowMs, rule.max, c.mode ?? "philosopher", c.authorEmail ?? null,
            c.parentId ?? null, c.replyToId ?? null, c.isAuthor ?? false, nonceFor(c),
          ],
        },
      ]);
      const inserted = results[3]?.[0];
      if (inserted) return { ok: true, comment: row(inserted) };
      if (c.replyToId != null && (results[2]?.length ?? 0) === 0) return { ok: false, targetRemoved: true };
      // Refused. Work out how long until a slot frees (read-only; the refusal itself was decided atomically above).
      const now = Date.now();
      const since = now - rule.windowMs;
      let retryAfterSeconds = 1;
      for (const by of [{ authorId: c.authorId }, { ipHash: c.ipHash }]) {
        const limit = checkRateLimit(await this.recentTimes(by, since), now);
        if (!limit.ok) retryAfterSeconds = Math.max(retryAfterSeconds, limit.retryAfterSeconds);
      }
      return { ok: false, retryAfterSeconds };
    },
    async listVisible(mode, postSlug) {
      await init();
      const rows = await db.query(
        `SELECT ${COLS} FROM comments WHERE mode = $1 AND post_slug = $2 AND status = 'visible' ORDER BY created_at ASC, id ASC LIMIT 500`,
        [mode, postSlug],
      );
      return rows.map(row);
    },
    async listAll(mode, postSlug) {
      await init();
      // The cap applies to visible rows; the recursive part adds their non-visible ancestors (placeholders).
      const rows = await db.query(
        `WITH RECURSIVE vis AS (
           SELECT id, parent_id FROM comments WHERE mode = $1 AND post_slug = $2 AND status = 'visible' ORDER BY created_at ASC, id ASC LIMIT 1000
         ), keep AS (
           SELECT id, parent_id FROM vis
           UNION
           SELECT c.id, c.parent_id FROM comments c JOIN keep k ON c.id = k.parent_id
         )
         SELECT ${COLS} FROM comments WHERE id IN (SELECT id FROM keep) ORDER BY created_at ASC, id ASC`,
        [mode, postSlug],
      );
      return rows.map(row);
    },
    async findById(id) {
      await init();
      const rows = await db.query(`SELECT ${COLS} FROM comments WHERE id = $1`, [id]);
      return rows[0] ? row(rows[0]) : null;
    },
    async notifyTarget(id) {
      await init();
      const rows = await db.query(`SELECT author_id, status, notify_replies, author_email, notify_nonce FROM comments WHERE id = $1`, [id]);
      const r = rows[0];
      if (!r) return null;
      return {
        authorId: String(r.author_id),
        status: r.status as StoredComment["status"],
        notifyReplies: r.notify_replies === true,
        email: r.author_email == null || r.author_email === "" ? null : String(r.author_email),
        notifyNonce: r.notify_nonce == null || r.notify_nonce === "" ? null : String(r.notify_nonce),
      };
    },
    async confirmNotify(commentId, nonce) {
      await init();
      const rows = await db.query(
        `UPDATE comments SET notify_replies = true
         WHERE id = $1 AND notify_nonce IS NOT NULL AND notify_nonce = $2 AND author_email IS NOT NULL AND status = 'visible'
         RETURNING id`,
        [commentId, nonce],
      );
      return rows.length > 0;
    },
    async reserveConfirmSend(addrHash, rule) {
      await init();
      const out = await db.transaction([
        { text: `SELECT pg_advisory_xact_lock(hashtextextended($1::text, 0))`, params: [`comment-confirm:${addrHash}`] },
        {
          text: `INSERT INTO comment_confirm_sends (addr_hash)
                 SELECT $1::text
                 WHERE (SELECT count(*) FROM comment_confirm_sends WHERE addr_hash = $1::text AND sent_at > now() - ($2::int * interval '1 millisecond')) < $3::int
                 RETURNING id`,
          params: [addrHash, rule.windowMs, rule.max],
        },
      ]);
      const id = out[1]?.[0]?.id;
      return id == null ? null : Number(id);
    },
    async releaseConfirmSend(reservationId) {
      await init();
      await db.query(`DELETE FROM comment_confirm_sends WHERE id = $1`, [reservationId]);
    },
    async stopOne(commentId) {
      await init();
      const rows = await db.query(
        `UPDATE comments SET notify_replies = false, notify_nonce = CASE WHEN notify_nonce IS NULL THEN NULL ELSE $2::text END WHERE id = $1 RETURNING id`,
        [commentId, newNonce()],
      );
      return rows.length > 0;
    },
    async stopAll(commentId) {
      await init();
      const rows = await db.query(
        `UPDATE comments SET notify_replies = false,
           notify_nonce = CASE WHEN notify_nonce IS NULL THEN NULL ELSE replace(gen_random_uuid()::text, '-', '') END
         WHERE author_email IS NOT NULL
           AND lower(author_email) = (SELECT lower(author_email) FROM comments WHERE id = $1)
         RETURNING id`,
        [commentId],
      );
      return rows.length > 0;
    },
    async listRecent(limit) {
      await init();
      const rows = await db.query(`SELECT ${COLS} FROM comments ORDER BY created_at DESC, id DESC LIMIT $1`, [limit]);
      return rows.map(row);
    },
    async remove(id, reason, removedBy = "admin") {
      await init();
      const rows = await db.query(
        `UPDATE comments SET status = 'removed', removed_reason = $2, removed_by = $3, removed_at = now()
         WHERE id = $1 AND status = 'visible' RETURNING id`,
        [id, reason, removedBy],
      );
      return rows.length > 0;
    },
    async deleteOwn(id, authorId) {
      await init();
      const rows = await db.query(
        `UPDATE comments SET status = 'deleted' WHERE id = $1 AND author_id = $2 AND status = 'visible' RETURNING id`,
        [id, authorId],
      );
      return rows.length > 0;
    },
    async removedCount(authorId) {
      await init();
      const rows = await db.query(`SELECT count(*)::int AS n FROM comments WHERE author_id = $1 AND status = 'removed'`, [authorId]);
      return Number(rows[0]?.n ?? 0);
    },
    async recentTimes(by, sinceMs) {
      await init();
      const col = by.authorId != null ? "author_id" : "ip_hash";
      const val = by.authorId ?? by.ipHash;
      if (val == null) return [];
      const rows = await db.query(`SELECT created_at FROM comments WHERE ${col} = $1 AND created_at > $2`, [
        val,
        new Date(sinceMs).toISOString(),
      ]);
      return rows.map((r) => (r.created_at instanceof Date ? r.created_at : new Date(String(r.created_at))).getTime());
    },
  };
}

const g = globalThis as unknown as { __commentStore?: Promise<CommentStore> };

/** Runs `make` and drops the cached promise if it rejects, so a failed setup is retried by the next request. */
function uncached(make: () => Promise<CommentStore>): Promise<CommentStore> {
  return make().catch((err) => {
    g.__commentStore = undefined;
    throw err;
  });
}

/**
 * The comment store for this deployment, or null when comments are not configured.
 * PGlite only when the stub is enabled (E2E_STUB=1 and not on Vercel); Neon when DATABASE_URL is set.
 * Both are imported dynamically so an unconfigured build never loads either.
 */
export function getCommentStore(): Promise<CommentStore | null> {
  if (isStubEnabled()) {
    return (g.__commentStore ??= uncached(async () => {
      const { createPgliteStore } = await import("./pglite");
      return createPgliteStore();
    }));
  }
  if (process.env.DATABASE_URL) {
    return (g.__commentStore ??= uncached(async () => {
      const { createNeonStore } = await import("./neon");
      return createNeonStore(process.env.DATABASE_URL as string);
    }));
  }
  return Promise.resolve(null);
}
