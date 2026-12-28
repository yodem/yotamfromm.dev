import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPgliteClient } from "../../src/lib/comments/pglite";
import { createStubMailer, type SentMail } from "../../src/lib/email";
import { runDigest } from "../../src/lib/newsletter/digest";
import { perRecipientSender } from "../../src/lib/newsletter/sender";
import { createSubscriberStore, type SubscriberStore } from "../../src/lib/newsletter/store";
import { hashToken, newToken } from "../../src/lib/newsletter/tokens";
import type { Item } from "../../src/lib/schema";
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

// Production bug: a Sunday run with 0 subscribers stored the week as finished, so "send now" said already-sent.

const NOW = new Date("2026-10-25T05:00:00Z");
const LATER = new Date("2026-10-25T09:00:00Z");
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
const run = (now = NOW) =>
  runDigest({ store, sender: perRecipientSender(createStubMailer(outbox), { secret: "s", baseUrl: BASE }), items, now, baseUrl: BASE });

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

describe("digest with no recipients", () => {
  it("returns no-recipients and stores no run", async () => {
    const r = await run();
    expect(r).toMatchObject({ reason: "no-recipients", sent: 0 });
    expect(await store.getDigestRun(r.week)).toBeNull();
    await active("a@example.com");
    expect(await run(LATER)).toMatchObject({ reason: "sent", sent: 1, recipients: 1 });
  });

  it("a week stored as finished with 0 recipients can be started again and reaches the current subscribers", async () => {
    const week = (await run()).week;
    const b = await store.beginDigestRun(week, ["philosopher/new"], NOW);
    if (b.status !== "started") throw new Error("expected a lease");
    await store.finishDigestRun(week, 0, 0, b.lease, NOW); // what production stored
    await active("a@example.com");
    expect(await run(LATER)).toMatchObject({ reason: "sent", sent: 1, recipients: 1 });
    expect(outbox).toHaveLength(1);
    expect(await run(LATER)).toMatchObject({ reason: "already-sent" });
    expect(outbox).toHaveLength(1);
  });

  it("a week finished with sent > 0 stays already-sent", async () => {
    await active("a@example.com");
    expect(await run()).toMatchObject({ reason: "sent", sent: 1 });
    expect(await run(LATER)).toMatchObject({ reason: "already-sent" });
    expect(outbox).toHaveLength(1);
  });
});
