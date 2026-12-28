import { beforeEach, describe, expect, it, vi } from "vitest";
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

// Review follow-ups on threaded comments: list cap counts visible rows only, a reply to a concurrently removed
// target is refused inside the insert transaction, and a confirm-mail slot is only spent by a mail that was sent.
const mailerState = vi.hoisted(() => ({
  mailer: null as null | { kind: "stub"; send: (m: unknown) => Promise<boolean>; sendWithOutcome?: (m: unknown) => Promise<"sent" | "rejected" | "unknown"> },
}));
vi.mock("../../src/lib/email", async (orig) => ({ ...(await orig<typeof import("../../src/lib/email")>()), getMailer: () => mailerState.mailer }));

import { createPgliteClient } from "../../src/lib/comments/pglite";
import { createSqlStore, type CommentStore, type SqlClient } from "../../src/lib/comments/store";
import { maybeSendConfirm } from "../../src/lib/comments/mails";
import { readerThread } from "../../src/lib/comments/thread";

const MODE = "philosopher";
const SLUG = "p";
const RULE = { max: 1000, windowMs: 600_000 };
let db: SqlClient;
let store: CommentStore;

beforeEach(async () => {
  db = await createPgliteClient();
  store = createSqlStore(db);
  await store.listVisible(MODE, SLUG); // creates the schema
  mailerState.mailer = null;
});

const base = (o: Record<string, unknown> = {}) => ({ mode: MODE, postSlug: SLUG, authorName: "דנה", authorId: "a1", body: "שלום", ipHash: "ip1", ...o });

describe("list cap counts visible comments only", () => {
  it("1000 removed rows do not hide the one visible comment", async () => {
    await db.query(
      `INSERT INTO comments (post_slug, author_name, author_id, body, status, mode)
       SELECT $1, 'x', 'u' || g, 'b', 'removed', $2 FROM generate_series(1, 1000) g`,
      [SLUG, MODE],
    );
    const visible = await store.add(base());
    const all = await store.listAll(MODE, SLUG);
    expect(all.map((c) => c.id)).toContain(visible.id);
    expect(readerThread(all).map((c) => c.id)).toEqual([visible.id]);
  });

  it("a visible reply under a removed parent still returns the parent as a placeholder", async () => {
    const parent = await store.add(base());
    const reply = await store.add(base({ parentId: parent.id, replyToId: parent.id }));
    await store.remove(parent.id, "x");
    await db.query(
      `INSERT INTO comments (post_slug, author_name, author_id, body, status, mode)
       SELECT $1, 'x', 'u' || g, 'b', 'removed', $2 FROM generate_series(1, 1000) g`,
      [SLUG, MODE],
    );
    const all = await store.listAll(MODE, SLUG);
    expect(all.map((c) => c.id)).toEqual([parent.id, reply.id]);
    expect(all[0].status).toBe("removed");
  });
});

describe("reply to a target removed before the insert", () => {
  it("inserts nothing and answers targetRemoved", async () => {
    const target = await store.add(base());
    await store.remove(target.id, "x"); // the route's pre-check saw it visible; now it is gone
    const res = await store.addIfAllowed(base({ authorId: "a2", ipHash: "ip2", parentId: target.id, replyToId: target.id }), RULE);
    expect(res).toMatchObject({ ok: false, targetRemoved: true });
    expect((await store.listAll(MODE, SLUG)).filter((c) => c.parentId === target.id)).toEqual([]);
  });

  it("still inserts a reply to a visible target", async () => {
    const target = await store.add(base());
    const res = await store.addIfAllowed(base({ authorId: "a2", ipHash: "ip2", parentId: target.id, replyToId: target.id }), RULE);
    expect(res.ok).toBe(true);
  });
});

describe("confirm-mail slots", () => {
  const sends = async () => Number((await db.query(`SELECT count(*)::int AS n FROM comment_confirm_sends`))[0].n);
  async function optedIn() {
    return store.add(base({ authorEmail: "d@example.com", notifyReplies: true }));
  }
  const ask = (id: number) => maybeSendConfirm(store, { commentId: id, email: "d@example.com", title: "t", secret: "s" });

  it("a definitely rejected send does not use up the daily cap", async () => {
    mailerState.mailer = { kind: "stub", send: async () => false, sendWithOutcome: async () => "rejected" };
    const c = await optedIn();
    for (let i = 0; i < 3; i++) expect(await ask(c.id)).toBe(false);
    expect(await sends()).toBe(0);
    const sent: unknown[] = [];
    mailerState.mailer = { kind: "stub", send: async (m) => (sent.push(m), true) };
    expect(await ask(c.id)).toBe(true);
    expect(sent).toHaveLength(1);
  });

  it("an unknown outcome (timeout, throw, plain false) keeps the slot spent, since the mail may have gone out", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const c = await optedIn();
    mailerState.mailer = { kind: "stub", send: async () => false, sendWithOutcome: async () => "unknown" };
    expect(await ask(c.id)).toBe(false);
    mailerState.mailer = { kind: "stub", send: async () => { throw new Error("boom"); } };
    expect(await ask(c.id)).toBe(false);
    mailerState.mailer = { kind: "stub", send: async () => false };
    expect(await ask(c.id)).toBe(false);
    expect(await sends()).toBe(3);
  });

  it("each confirm send carries a stable idempotency key per reservation", async () => {
    const seen: { idempotencyKey?: string }[] = [];
    mailerState.mailer = { kind: "stub", send: async (m) => (seen.push(m as { idempotencyKey?: string }), true) };
    const c = await optedIn();
    expect(await ask(c.id)).toBe(true);
    expect(seen[0].idempotencyKey).toMatch(new RegExp(`^comment-confirm-${c.id}-\\d+$`));
  });

  it("with no mailer configured nothing is reserved", async () => {
    mailerState.mailer = null;
    const c = await optedIn();
    expect(await ask(c.id)).toBe(false);
    expect(await sends()).toBe(0);
  });
});
