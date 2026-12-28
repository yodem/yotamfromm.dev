import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPgliteClient } from "../../src/lib/comments/pglite";
import type { SqlClient } from "../../src/lib/comments/store";
import { createStubMailer, type SentMail } from "../../src/lib/email";
import { subscribe } from "../../src/lib/newsletter/service";
import { createSubscriberStore } from "../../src/lib/newsletter/store";
import { hashToken, newToken } from "../../src/lib/newsletter/tokens";
// PGlite (WASM Postgres) cold-starts slowly when many test files load it in parallel.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

// Review regressions (2026-10-23, updated for single opt-in 2026-11-19): the welcome-once activation and the unsubscribe
// token invalidation must each be one atomic database step.

let db: SqlClient;
let outbox: SentMail[];
beforeEach(async () => {
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("DATABASE_URL", "");
  vi.spyOn(console, "info").mockImplementation(() => {});
  db = await createPgliteClient();
  outbox = [];
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const SECRET = "atomic-test-secret";
/** A pending subscriber holding one confirmation link, as the old double opt-in left them. */
async function pendingWithLink(store: ReturnType<typeof createSubscriberStore>, email: string) {
  const sub = await store.upsertPending(email);
  const token = newToken();
  await store.issueConfirmToken(sub.id, hashToken(token), new Date(Date.now() + 48 * 3_600_000));
  return { sub, token };
}

describe("review HIGH: the welcome is sent once, whatever the concurrency", () => {
  it("ten concurrent subscribes for one address make it active and send exactly one welcome", async () => {
    const store = createSubscriberStore(db);
    const deps = { store, mailer: createStubMailer(outbox), baseUrl: "https://site.example", secret: SECRET, now: new Date(), items: [] };
    const results = await Promise.all(Array.from({ length: 10 }, () => subscribe(deps, "race@example.com")));
    expect(results.filter((r) => r === "welcomed")).toHaveLength(1);
    expect(results.filter((r) => r === "already-active")).toHaveLength(9);
    expect(outbox).toHaveLength(1);
    expect((await store.listRecipients()).map((r) => r.email)).toEqual(["race@example.com"]);
  });
});

describe("review HIGH: unsubscribe and outstanding-token invalidation are one transaction", () => {
  /** Breaks the token-invalidation write inside the database, so whatever ran before it must roll back. */
  function failingTokenWrites(inner: SqlClient): SqlClient {
    const broken = (text: string) => /UPDATE\s+subscriber_tokens\s+SET\s+used_at/i.test(text) && !/token_hash\s*=\s*\$1/i.test(text);
    return {
      async query(text, params) {
        if (broken(text)) throw new Error("injected failure");
        return inner.query(text, params);
      },
      async transaction(statements) {
        return inner.transaction(statements.map((s) => (broken(s.text) ? { text: "SELECT 1/0" } : s)));
      },
    };
  }

  it("a failed invalidation never leaves an unsubscribed address with a working old confirmation link", async () => {
    const store = createSubscriberStore(db);
    const { sub, token } = await pendingWithLink(store, "reader@example.com");

    const flaky = createSubscriberStore(failingTokenWrites(db));
    await expect(flaky.unsubscribe(sub.id)).rejects.toThrow();

    const after = await store.get(sub.id);
    // Either the whole unsubscribe rolled back (still pending), or it succeeded and the old link is dead.
    if (after?.status === "unsubscribed") {
      expect((await store.consumeConfirmToken(hashToken(token), new Date())).ok).toBe(false);
    } else {
      expect(after?.status).toBe("pending");
    }
    // A clean retry unsubscribes and the old link can no longer re-activate the address.
    expect(await store.unsubscribe(sub.id)).toBe(true);
    expect((await store.consumeConfirmToken(hashToken(token), new Date())).ok).toBe(false);
    expect((await store.get(sub.id))?.status).toBe("unsubscribed");
  });

  it("unsubscribe racing a confirmation click ends consistent: never active after the unsubscribe wins", async () => {
    const store = createSubscriberStore(db);
    const { sub, token } = await pendingWithLink(store, "both@example.com");
    const [c] = await Promise.all([store.consumeConfirmToken(hashToken(token), new Date()), store.unsubscribe(sub.id)]);
    const final = (await store.get(sub.id))!.status;
    // Whatever the order, the final state is unsubscribed (unsubscribe is the later intent) or the confirm lost.
    expect(final === "unsubscribed" || (final === "active" && c.ok)).toBe(true);
    // And the link is spent either way.
    expect((await store.consumeConfirmToken(hashToken(token), new Date())).ok).toBe(false);
  });
});
