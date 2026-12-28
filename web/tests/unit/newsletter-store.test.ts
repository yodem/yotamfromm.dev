import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPgliteClient } from "../../src/lib/comments/pglite";
import type { SqlClient } from "../../src/lib/comments/store";
import { createSubscriberStore, type SubscriberStore } from "../../src/lib/newsletter/store";
import { hashToken, newToken, unsubscribeToken, verifyUnsubscribeToken } from "../../src/lib/newsletter/tokens";
// PGlite (WASM Postgres) cold-starts slowly when many test files load it in parallel.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });


// Every test builds its own in-memory PGlite store: nothing here can reach Neon or Resend.
let store: SubscriberStore;
let db: SqlClient;
beforeEach(async () => {
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("DATABASE_URL", "");
  db = await createPgliteClient();
  store = createSubscriberStore(db);
});
afterEach(() => vi.unstubAllEnvs());

const NOW = new Date("2026-10-22T12:00:00Z");
const hours = (h: number) => new Date(NOW.getTime() + h * 3_600_000);

async function pendingWithToken(email = "reader@example.com", expiresAt = hours(48)) {
  const sub = await store.upsertPending(email);
  const token = newToken();
  await store.issueConfirmToken(sub.id, hashToken(token), expiresAt);
  return { sub, token };
}

describe("subscribers: pending rows and legacy confirmation links", () => {
  it("a new address is pending, stored lower-case, and the same address twice is one row", async () => {
    const a = await store.upsertPending("Reader@Example.com");
    const b = await store.upsertPending("reader@example.com");
    expect(a.id).toBe(b.id);
    expect(a.status).toBe("pending");
    expect((await store.get(a.id))?.email).toBe("reader@example.com");
  });

  it("a valid token confirms once", async () => {
    const { sub, token } = await pendingWithToken();
    const r = await store.consumeConfirmToken(hashToken(token), NOW);
    expect(r).toEqual({ ok: true, subscriberId: sub.id });
    expect((await store.get(sub.id))?.status).toBe("active");
  });

  it("token replay is rejected", async () => {
    const { token } = await pendingWithToken();
    expect((await store.consumeConfirmToken(hashToken(token), NOW)).ok).toBe(true);
    expect(await store.consumeConfirmToken(hashToken(token), NOW)).toEqual({ ok: false, reason: "used" });
  });

  it("concurrent use of one token confirms exactly once", async () => {
    const { token } = await pendingWithToken();
    const rs = await Promise.all(Array.from({ length: 5 }, () => store.consumeConfirmToken(hashToken(token), NOW)));
    expect(rs.filter((r) => r.ok)).toHaveLength(1);
  });

  it("an expired token is rejected and the address stays pending", async () => {
    const { sub, token } = await pendingWithToken("late@example.com", hours(48));
    expect(await store.consumeConfirmToken(hashToken(token), hours(49))).toEqual({ ok: false, reason: "expired" });
    expect((await store.get(sub.id))?.status).toBe("pending");
  });

  it("an unknown token is rejected", async () => {
    expect(await store.consumeConfirmToken(hashToken(newToken()), NOW)).toEqual({ ok: false, reason: "unknown" });
  });

  it("only the hash is stored, never the token itself", async () => {
    const { token } = await pendingWithToken();
    expect(JSON.stringify(await db.query("SELECT * FROM subscriber_tokens"))).not.toContain(token);
  });

  it("confirming spends the subscriber's other outstanding tokens", async () => {
    const { sub, token } = await pendingWithToken();
    const second = newToken();
    await store.issueConfirmToken(sub.id, hashToken(second), hours(48));
    await store.consumeConfirmToken(hashToken(token), NOW);
    expect((await store.consumeConfirmToken(hashToken(second), NOW)).ok).toBe(false);
  });
});

describe("subscribers: unsubscribe and pause", () => {
  it("unsubscribe works, is idempotent, and removes the address from the recipients", async () => {
    const { sub, token } = await pendingWithToken();
    await store.consumeConfirmToken(hashToken(token), NOW);
    expect((await store.listRecipients()).map((r) => r.id)).toEqual([sub.id]);
    expect(await store.unsubscribe(sub.id)).toBe(true);
    expect(await store.unsubscribe(sub.id)).toBe(true);
    expect((await store.get(sub.id))?.status).toBe("unsubscribed");
    expect(await store.listRecipients()).toEqual([]);
  });

  it("unsubscribing an unknown id reports false", async () => {
    expect(await store.unsubscribe(99_999)).toBe(false);
  });

  it("an unsubscribed address that subscribes again goes back to pending through the legacy upsert", async () => {
    const { sub, token } = await pendingWithToken();
    await store.consumeConfirmToken(hashToken(token), NOW);
    await store.unsubscribe(sub.id);
    expect((await store.upsertPending("reader@example.com")).status).toBe("pending");
  });

  it("a paused subscriber gets no digest; resuming brings them back", async () => {
    const { sub, token } = await pendingWithToken();
    await store.consumeConfirmToken(hashToken(token), NOW);
    await store.setSubscriberPaused(sub.id, true);
    expect(await store.listRecipients()).toEqual([]);
    await store.setSubscriberPaused(sub.id, false);
    expect(await store.listRecipients()).toHaveLength(1);
  });

  it("the newsletter-wide pause flag defaults to off and can be switched", async () => {
    expect(await store.isPaused()).toBe(false);
    await store.setPaused(true);
    expect(await store.isPaused()).toBe(true);
  });

  it("counts by status for the admin panel", async () => {
    const { token } = await pendingWithToken("a@example.com");
    await store.consumeConfirmToken(hashToken(token), NOW);
    await store.upsertPending("b@example.com");
    expect(await store.counts()).toEqual({ pending: 1, active: 1, unsubscribed: 0, paused: 0 });
  });
});

describe("subscribers: single opt-in (activate)", () => {
  it("a new address is inserted active, lower-cased, with confirmed_at set; the second call changes nothing", async () => {
    const a = await store.activate("Fresh@Example.com");
    expect(a.becameActive).toBe(true);
    expect(a.subscriber).toMatchObject({ email: "fresh@example.com", status: "active", paused: false });
    expect((await db.query("SELECT confirmed_at FROM subscribers WHERE id = $1", [a.subscriber.id]))[0].confirmed_at).not.toBeNull();
    const b = await store.activate("fresh@example.com");
    expect(b).toMatchObject({ becameActive: false, subscriber: { id: a.subscriber.id, status: "active" } });
  });

  it("a pending address becomes active; an unsubscribed one stays unsubscribed and is reported as such", async () => {
    const p = await store.upsertPending("p@example.com");
    expect((await store.activate("p@example.com")).becameActive).toBe(true);
    await store.unsubscribe(p.id);
    expect((await db.query("SELECT unsubscribed_at FROM subscribers WHERE id = $1", [p.id]))[0].unsubscribed_at).not.toBeNull();
    const again = await store.activate("p@example.com");
    expect(again).toMatchObject({ becameActive: false, wasUnsubscribed: true, subscriber: { id: p.id, status: "unsubscribed" } });
    expect((await db.query("SELECT unsubscribed_at FROM subscribers WHERE id = $1", [p.id]))[0].unsubscribed_at).not.toBeNull();
  });

  it("a paused active subscriber stays paused and is not reported as changed", async () => {
    const a = await store.activate("z@example.com");
    await store.setSubscriberPaused(a.subscriber.id, true);
    expect(await store.activate("z@example.com")).toMatchObject({ becameActive: false, subscriber: { paused: true } });
  });

  it("concurrent activations of one address change it exactly once", async () => {
    const rs = await Promise.all(Array.from({ length: 8 }, () => store.activate("race@example.com")));
    expect(rs.filter((r) => r.becameActive)).toHaveLength(1);
    expect(new Set(rs.map((r) => r.subscriber.id)).size).toBe(1);
  });

  it("activatePendingBatch activates only pending rows and returns them; unsubscribed and paused rows are untouched", async () => {
    const p1 = await store.upsertPending("p1@example.com");
    const p2 = await store.upsertPending("p2@example.com");
    const gone = await store.upsertPending("gone@example.com");
    await store.unsubscribe(gone.id);
    const live = (await store.activate("live@example.com")).subscriber;
    await store.setSubscriberPaused(live.id, true);
    expect(await store.activatePendingBatch(25)).toEqual([
      { id: p1.id, email: "p1@example.com" },
      { id: p2.id, email: "p2@example.com" },
    ]);
    expect(await store.counts()).toEqual({ pending: 0, active: 2, unsubscribed: 1, paused: 1 });
    expect(await store.activatePendingBatch(25)).toEqual([]);
  });

  it("activatePendingBatch takes at most `limit` rows by id; countActivatable ignores paused and rejoin-pending rows", async () => {
    const ps = [];
    for (let i = 0; i < 5; i++) ps.push(await store.upsertPending(`b${i}@example.com`));
    const paused = await store.upsertPending("bp@example.com");
    await store.setSubscriberPaused(paused.id, true);
    const left = (await store.activate("bl@example.com")).subscriber;
    await store.unsubscribe(left.id);
    await store.upsertPending("bl@example.com"); // rejoin-pending: unsubscribed_at stays set
    expect(await store.countActivatable()).toBe(5);
    expect((await store.activatePendingBatch(2)).map((r) => r.id)).toEqual([ps[0].id, ps[1].id]);
    expect(await store.countActivatable()).toBe(3);
    expect(await store.activatePendingBatch(0)).toEqual([]);
  });
});

describe("digest runs: one per week", () => {
  // claimDigestWeek became beginDigestRun (2026-10-23 review): a released or lapsed lease can be taken again.
  it("a live lease is held once; a finished week is closed", async () => {
    const a = await store.beginDigestRun("2026-W43", ["a"], NOW);
    expect(a.status).toBe("started");
    expect(await store.beginDigestRun("2026-W43", ["a"], NOW)).toEqual({ status: "in-progress" });
    await store.finishDigestRun("2026-W43", 3, 3, (a as { lease: string }).lease, NOW);
    expect(await store.beginDigestRun("2026-W43", ["a"], NOW)).toEqual({ status: "already-sent" });
    expect(await store.getDigestRun("2026-W43")).toMatchObject({ week: "2026-W43", recipients: 3, sent: 3, finished: true });
  });

  it("a released lease can be taken again; checkpoints are idempotent", async () => {
    const s = await store.upsertPending("a@example.com");
    const a = (await store.beginDigestRun("2026-W44", ["a"], NOW)) as { status: "started"; lease: string };
    expect(a.status).toBe("started");
    await store.markDelivered("2026-W44", s.id, NOW, a.lease);
    await store.markDelivered("2026-W44", s.id, NOW, a.lease);
    await store.releaseDigestRun("2026-W44", a.lease);
    expect(await store.beginDigestRun("2026-W44", ["a"], NOW)).toMatchObject({ status: "started" });
    expect(await store.deliveredIds("2026-W44")).toEqual([s.id]);
    expect(await store.getDigestRun("2026-W44")).toMatchObject({ finished: false });
  });
});

describe("digest lease generation", () => {
  it("a run whose lease lapsed and was taken over cannot release, checkpoint or finish the newer claim", async () => {
    const s = await store.upsertPending("a@example.com");
    const lapse = new Date(NOW.getTime() + 24 * 3_600_000);
    const A = (await store.beginDigestRun("2026-W45", ["a"], NOW)) as { status: "started"; lease: string };
    const B = (await store.beginDigestRun("2026-W45", ["a"], lapse)) as { status: "started"; lease: string };
    expect(A.status).toBe("started");
    expect(B.status).toBe("started");
    expect(B.lease).not.toBe(A.lease);
    await store.releaseDigestRun("2026-W45", A.lease); // no-op: B's lease survives
    expect(await store.beginDigestRun("2026-W45", ["a"], lapse)).toEqual({ status: "in-progress" });
    await store.markDelivered("2026-W45", s.id, NOW, A.lease); // no-op
    expect(await store.deliveredIds("2026-W45")).toEqual([]);
    await store.finishDigestRun("2026-W45", 1, 1, A.lease, NOW); // no-op
    expect(await store.getDigestRun("2026-W45")).toMatchObject({ finished: false });
    await store.finishDigestRun("2026-W45", 1, 1, B.lease, NOW);
    expect(await store.getDigestRun("2026-W45")).toMatchObject({ finished: true, sent: 1 });
  });
});

describe("activatePendingBatch", () => {
  it("activatePendingBatch skips a paused pending row", async () => {
    const p = await store.upsertPending("paused-pending@example.com");
    const q = await store.upsertPending("q@example.com");
    await store.setSubscriberPaused(p.id, true);
    expect(await store.activatePendingBatch(25)).toEqual([{ id: q.id, email: "q@example.com" }]);
    expect((await store.get(p.id))?.status).toBe("pending");
  });
});

describe("unsubscribe tokens", () => {
  it("round-trips the subscriber id and rejects tampering or another secret", () => {
    const t = unsubscribeToken("s3cret", 42);
    expect(verifyUnsubscribeToken("s3cret", t)).toBe(42);
    expect(verifyUnsubscribeToken("other", t)).toBeNull();
    expect(verifyUnsubscribeToken("s3cret", t.replace(/^42/, "43"))).toBeNull();
    expect(verifyUnsubscribeToken("s3cret", "garbage")).toBeNull();
    expect(verifyUnsubscribeToken("s3cret", "")).toBeNull();
  });

  it("confirm tokens are long random strings", () => {
    const a = newToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(newToken()).not.toBe(a);
    expect(hashToken(a)).toMatch(/^[0-9a-f]{64}$/);
  });
});
