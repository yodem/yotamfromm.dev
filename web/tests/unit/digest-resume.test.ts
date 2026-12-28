import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPgliteClient } from "../../src/lib/comments/pglite";
import { createStubMailer, type Mailer, type SentMail } from "../../src/lib/email";
import { runDigest } from "../../src/lib/newsletter/digest";
import { perRecipientSender, type DigestSender } from "../../src/lib/newsletter/sender";
import { createSubscriberStore, type SubscriberStore } from "../../src/lib/newsletter/store";
import { hashToken, newToken } from "../../src/lib/newsletter/tokens";
import type { Item } from "../../src/lib/schema";
// PGlite (WASM Postgres) cold-starts slowly when many test files load it in parallel.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

// Review regressions (2026-10-23, HIGH): a digest run that fails before or during sending must not burn the week,
// a run that delivers nothing must not report "sent", and a retry must mail only the recipients still missing.

const NOW = new Date("2026-10-25T05:00:00Z"); // Sunday cron
const LATER = new Date("2026-10-25T05:10:00Z");
const BASE = "https://site.example";
const items: Item[] = [
  {
    mode: "philosopher", type: "post", title: "כותרת", summary: "תקציר", category: "c", tags: [], lang: "he",
    status: "published", publishedAt: "2026-10-20", comments: true, sample: true, slug: "new", body: "",
  },
];

let store: SubscriberStore;
let outbox: SentMail[];

async function active(email: string) {
  const s = await store.upsertPending(email);
  const t = newToken();
  await store.issueConfirmToken(s.id, hashToken(t), new Date(NOW.getTime() + 86_400_000));
  await store.consumeConfirmToken(hashToken(t), NOW);
  return s;
}

const run = (mailer: Mailer, now = NOW, s: SubscriberStore = store) =>
  runDigest({ store: s, sender: perRecipientSender(mailer, { secret: "s", baseUrl: BASE }), items, now, baseUrl: BASE });

beforeEach(async () => {
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("DATABASE_URL", "");
  vi.spyOn(console, "info").mockImplementation(() => {});
  store = createSubscriberStore(await createPgliteClient());
  outbox = [];
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("review HIGH: digest runs are resumable", () => {
  it("listRecipients throwing does not burn the week: the retry delivers", async () => {
    await active("a@example.com");
    const flaky: SubscriberStore = { ...store, listRecipients: async () => Promise.reject(new Error("db down")) };
    await expect(run(createStubMailer(outbox), NOW, flaky)).rejects.toThrow("db down");
    expect(outbox).toHaveLength(0);
    const r = await run(createStubMailer(outbox), LATER);
    expect(r).toMatchObject({ reason: "sent", sent: 1, recipients: 1 });
    expect(outbox.map((m) => m.to)).toEqual([["a@example.com"]]);
  });

  it("a provider that refuses every message reports failed, and a later retry sends", async () => {
    await active("a@example.com");
    await active("b@example.com");
    const refusing: Mailer = { kind: "stub", send: async () => false };
    expect(await run(refusing)).toMatchObject({ reason: "failed", sent: 0, recipients: 2 });
    expect(await store.getDigestRun("2026-W43")).toMatchObject({ finished: false });
    expect(await run(createStubMailer(outbox), LATER)).toMatchObject({ reason: "sent", sent: 2, recipients: 2 });
    expect(await run(createStubMailer(outbox), LATER)).toMatchObject({ reason: "already-sent" });
    expect(outbox).toHaveLength(2);
  });

  it("a partial run reports partial and the retry mails only the missing recipients, once each", async () => {
    await active("a@example.com");
    await active("b@example.com");
    await active("c@example.com");
    const stub = createStubMailer(outbox);
    const flaky: Mailer = { kind: "stub", send: async (m) => (m.to[0] === "b@example.com" ? false : stub.send(m)) };
    expect(await run(flaky)).toMatchObject({ reason: "partial", sent: 2, recipients: 3 });
    expect(await run(stub, LATER)).toMatchObject({ reason: "sent", sent: 3, recipients: 3 });
    expect(outbox.map((m) => m.to[0]).sort()).toEqual(["a@example.com", "b@example.com", "c@example.com"]);
  });

  it("a crash mid-send keeps the checkpoints: the retry mails only the rest", async () => {
    await active("a@example.com");
    await active("b@example.com");
    const stub = createStubMailer(outbox);
    // Delivers the first recipient, checkpoints it, then dies (an uncaught error out of the send step).
    const crashing: DigestSender = {
      kind: "per-recipient",
      async sendDigest(job) {
        const r = job.recipients[0];
        await stub.send({ to: [r.email], subject: job.subject, text: job.render("u").text });
        await job.onDelivered?.(r.id);
        throw new Error("process killed");
      },
    };
    await expect(runDigest({ store, sender: crashing, items, now: NOW, baseUrl: BASE })).rejects.toThrow("process killed");
    expect(outbox.map((m) => m.to[0])).toEqual(["a@example.com"]);
    expect(await run(stub, LATER)).toMatchObject({ reason: "sent", sent: 2, recipients: 2 });
    expect(outbox.map((m) => m.to[0])).toEqual(["a@example.com", "b@example.com"]);
  });

  it("a run that died without releasing its lease blocks retries until the lease lapses", async () => {
    await active("a@example.com");
    expect(await store.beginDigestRun("2026-W43", ["philosopher/new"], NOW)).toMatchObject({ status: "started" });
    // nothing released (the process vanished): an immediate retry is in progress, a retry after the lease runs
    expect(await run(createStubMailer(outbox), new Date(NOW.getTime() + 60_000))).toMatchObject({ reason: "in-progress" });
    expect(await run(createStubMailer(outbox), new Date(NOW.getTime() + 16 * 60_000))).toMatchObject({ reason: "sent", sent: 1 });
  });

  it("concurrent runs mail each address once", async () => {
    await active("a@example.com");
    await active("b@example.com");
    const rs = await Promise.all([run(createStubMailer(outbox)), run(createStubMailer(outbox)), run(createStubMailer(outbox))]);
    expect(rs.filter((r) => r.reason === "sent")).toHaveLength(1);
    expect(outbox.map((m) => m.to[0]).sort()).toEqual(["a@example.com", "b@example.com"]);
  });

  it("a week with no recipients reports no-recipients and leaves the week open", async () => {
    expect(await run(createStubMailer(outbox))).toMatchObject({ reason: "no-recipients", sent: 0 });
    expect(await run(createStubMailer(outbox), LATER)).toMatchObject({ reason: "no-recipients" });
  });
});
