import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPgliteClient } from "../../src/lib/comments/pglite";
import type { SqlClient } from "../../src/lib/comments/store";
import { createSubscriberStore } from "../../src/lib/newsletter/store";
// PGlite (WASM Postgres) cold-starts slowly when many test files load it in parallel.
vi.setConfig({ testTimeout: 60_000, hookTimeout: 30_000 });

// R8 (2026-10-23) stress, updated for single opt-in (2026-11-19): the one welcome per address must not depend on timing. N concurrent subscribe
// requests for one address, from N different IPs, through the real route, against a database that answers every
// statement after a random delay. The same harness run against a naive count-then-insert over-issues, so it can see
// a race when there is one.

const N = 25;
const ROUNDS = 4;
const ADDRESS = "stress@example.com";

const pause = (maxMs: number) => new Promise((r) => setTimeout(r, Math.random() * maxMs));

/** A SqlClient whose every call, and every statement inside a transaction, waits a random 0-maxMs first. */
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

const g = globalThis as unknown as { __newsletterStore?: unknown; __mailOutbox?: { to: string[] }[]; __subscribeHits?: unknown };

beforeEach(() => {
  vi.resetModules();
  delete g.__newsletterStore;
  delete g.__mailOutbox;
  delete g.__subscribeHits;
  vi.stubEnv("E2E_STUB", "1");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("DATABASE_URL", "");
  vi.stubEnv("SITE_URL", "http://localhost");
  vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("network must not be used"))));
  vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const subscribeReq = (ip: string) =>
  new Request("http://localhost/api/newsletter/subscribe/", {
    method: "POST",
    headers: { host: "localhost", origin: "http://localhost", "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify({ email: ADDRESS }),
  });

describe("one welcome per address under concurrency and delay", () => {
  it(`${N} concurrent route POSTs for one address, ${ROUNDS} rounds: exactly one welcome mail and one active row each time`, async () => {
    for (let round = 0; round < ROUNDS; round++) {
      vi.resetModules();
      delete g.__mailOutbox;
      delete g.__subscribeHits;
      const db = await createPgliteClient();
      const store = createSubscriberStore(jittered(db));
      g.__newsletterStore = Promise.resolve(store);
      const { POST } = await import("../../src/app/api/newsletter/subscribe/route");

      const res = await Promise.all(Array.from({ length: N }, (_, i) => POST(subscribeReq(`203.0.113.${i + 1}`))));
      expect(res.map((r) => r.status)).toEqual(Array(N).fill(202)); // the same answer every time (no enumeration)

      const mails = ((g.__mailOutbox as { to: string[] }[] | undefined) ?? []).filter((m) => m.to.includes(ADDRESS));
      expect(mails).toHaveLength(1);
      expect(await store.listRecipients()).toHaveLength(1);
    }
  });

  it("control: a naive 'mail whenever the row was pending a moment ago' over-sends (the harness can see a race)", async () => {
    const db = jittered(await createPgliteClient());
    const store = createSubscriberStore(db);
    const naive = async () => {
      const before = await store.upsertPending(ADDRESS);
      await store.activate(ADDRESS);
      return before.status !== "active";
    };
    const mails = (await Promise.all(Array.from({ length: N }, naive))).filter(Boolean).length;
    expect(mails).toBeGreaterThan(1);
  });
});
