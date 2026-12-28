import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPgliteClient } from "../../src/lib/comments/pglite";
import { RATE_LIMIT } from "../../src/lib/comments/ratelimit";
import { createSqlStore, type SqlClient } from "../../src/lib/comments/store";
// PGlite (WASM Postgres) cold-starts slowly when many test files load it in parallel.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 30_000 });

// R8 (2026-10-23) stress: the comment rate limit (3 per 10 minutes per IP and per author) must not depend on timing.
// N concurrent posts from one IP, through the real route, against a database that answers every statement after a
// random delay. The same harness run against a naive count-then-insert over-admits, so it can see a race.

const N = 25;
const ROUNDS = 4;

const pause = (maxMs: number) => new Promise((r) => setTimeout(r, Math.random() * maxMs));

/** A SqlClient whose every call waits a random 0-maxMs before and after it runs. */
function jittered(inner: SqlClient, maxMs = 6): SqlClient {
  return {
    async query(text, params) {
      await pause(maxMs);
      const rows = await inner.query(text, params);
      await pause(maxMs);
      return rows;
    },
    async transaction(statements) {
      await pause(maxMs);
      const out = await inner.transaction(statements);
      await pause(maxMs);
      return out;
    },
  };
}

vi.mock("@/lib/session", () => ({ getSession: async () => null }));
vi.mock("@/lib/items", () => ({ getItem: (mode: string, slug: string) => ({ mode, slug, type: "post", comments: true }) }));
vi.mock("next/server", () => ({ after: () => {} }));

const g = globalThis as unknown as { __commentStore?: unknown };

beforeEach(() => {
  vi.resetModules();
  delete g.__commentStore;
  vi.stubEnv("E2E_STUB", "1");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("COMMENTS_SSO_ONLY", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.doUnmock("@neondatabase/serverless");
});

const post = (i: number) =>
  new Request("http://localhost/api/comments/", {
    method: "POST",
    headers: { host: "localhost", origin: "http://localhost", "content-type": "application/json", "x-forwarded-for": "203.0.113.50" },
    body: JSON.stringify({ mode: "philosopher", slug: "stress", name: `קורא ${i}`, body: `תגובה ${i}` }),
  });

describe("comment rate limit under concurrency and delay", () => {
  it(`${N} concurrent route POSTs from one IP, ${ROUNDS} rounds: exactly ${RATE_LIMIT.max} stored each time`, async () => {
    for (let round = 0; round < ROUNDS; round++) {
      vi.resetModules();
      const store = createSqlStore(jittered(await createPgliteClient()));
      g.__commentStore = Promise.resolve(store);
      const { POST } = await import("../../src/app/api/comments/route");

      const res = await Promise.all(Array.from({ length: N }, (_, i) => POST(post(i))));
      const statuses = res.map((r) => r.status);
      expect(statuses.filter((s) => s === 201)).toHaveLength(RATE_LIMIT.max);
      expect(statuses.filter((s) => s === 429)).toHaveLength(N - RATE_LIMIT.max);
      expect(await store.listVisible("philosopher", "stress")).toHaveLength(RATE_LIMIT.max);
    }
  });

  it(`${N} concurrent addIfAllowed by one author from ${N} IPs: the author bucket admits exactly ${RATE_LIMIT.max}`, async () => {
    const store = createSqlStore(jittered(await createPgliteClient()));
    const results = await Promise.all(
      Array.from({ length: N }, (_, i) =>
        store.addIfAllowed({ postSlug: "p", authorName: "n", authorId: "same-author", body: "b", ipHash: `ip-${i}` }, RATE_LIMIT),
      ),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(RATE_LIMIT.max);
  });

  it("control: the same load against a naive count-then-insert over-admits (the harness can see a race)", async () => {
    const store = createSqlStore(jittered(await createPgliteClient()));
    const naive = async (i: number) => {
      const times = await store.recentTimes({ ipHash: "same-ip" }, Date.now() - RATE_LIMIT.windowMs);
      if (times.length >= RATE_LIMIT.max) return false;
      await store.add({ postSlug: "p", authorName: "n", authorId: `u${i}`, body: "b", ipHash: "same-ip" });
      return true;
    };
    const admitted = (await Promise.all(Array.from({ length: N }, (_, i) => naive(i)))).filter(Boolean).length;
    expect(admitted).toBeGreaterThan(RATE_LIMIT.max);
  });
});

describe("Neon client", () => {
  it("runs every transaction at READ COMMITTED, which the lock-then-count pattern needs", async () => {
    const transaction = vi.fn(async (queries: unknown[], _opts?: unknown) => queries.map(() => []));
    vi.doMock("@neondatabase/serverless", () => ({
      neon: () => Object.assign(() => {}, { query: (text: string, params: unknown[]) => ({ text, params }), transaction }),
    }));
    const { createNeonClient } = await import("../../src/lib/comments/neon");
    const db = await createNeonClient("postgres://test@db.invalid/x");
    await db.transaction([{ text: "SELECT 1" }, { text: "SELECT 2" }]);
    expect(transaction).toHaveBeenCalledTimes(1);
    expect(transaction.mock.calls[0][1]).toEqual({ isolationLevel: "ReadCommitted" });
  });
});
