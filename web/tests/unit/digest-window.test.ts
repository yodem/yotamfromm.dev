import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPgliteClient } from "../../src/lib/comments/pglite";
import { createStubMailer, type SentMail } from "../../src/lib/email";
import { digestPeriod, runDigest, selectDigestItems } from "../../src/lib/newsletter/digest";
import { buildDigestPreview } from "../../src/lib/newsletter/preview";
import { perRecipientSender } from "../../src/lib/newsletter/sender";
import { createSubscriberStore, type SubscriberStore } from "../../src/lib/newsletter/store";
import { hashToken, newToken } from "../../src/lib/newsletter/tokens";
import type { Item } from "../../src/lib/schema";
// PGlite (WASM Postgres) cold-starts slowly when many test files load it in parallel.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

// Review regression (2026-10-23): the reporting window is fixed per digest key, whatever day a run happens.

const item = (slug: string, publishedAt: string): Item => ({
  mode: "philosopher",
  type: "post",
  title: slug,
  summary: "",
  category: "c",
  tags: [],
  lang: "he",
  status: "published",
  publishedAt,
  comments: true,
  sample: true,
  slug,
  body: "",
});
const BASE = "https://site.example";

describe("digestPeriod", () => {
  it("is the last complete Sunday-Saturday week before the run day, keyed by the ISO week of that Saturday", () => {
    expect(digestPeriod(new Date("2026-10-25T05:00:00Z"))).toEqual({ key: "2026-W43", from: "2026-10-18", to: "2026-10-24" });
    // Monday to Saturday after it: the same period and key as that Sunday's cron.
    for (const d of ["2026-10-26", "2026-10-28", "2026-10-31"]) {
      expect(digestPeriod(new Date(`${d}T20:00:00Z`))).toEqual({ key: "2026-W43", from: "2026-10-18", to: "2026-10-24" });
    }
    expect(digestPeriod(new Date("2026-11-01T05:00:00Z"))).toEqual({ key: "2026-W44", from: "2026-10-25", to: "2026-10-31" });
  });

  it("every date lies in exactly one period", () => {
    const seen = new Map<string, string>();
    for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2027, 2, 1); t += 86_400_000) {
      const p = digestPeriod(new Date(t));
      for (let d = new Date(`${p.from}T00:00:00Z`).getTime(); d <= new Date(`${p.to}T00:00:00Z`).getTime(); d += 86_400_000) {
        const day = new Date(d).toISOString().slice(0, 10);
        const prev = seen.get(day);
        if (prev) expect(prev).toBe(p.key);
        seen.set(day, p.key);
      }
    }
  });
});

describe("runDigest across a manual send between two crons", () => {
  let store: SubscriberStore;
  let outbox: SentMail[];
  const items = [item("oct-20", "2026-10-20"), item("oct-28", "2026-10-28")];
  const run = (now: Date) =>
    runDigest({ store, sender: perRecipientSender(createStubMailer(outbox), { secret: "s", baseUrl: BASE }), items, now, baseUrl: BASE });

  beforeEach(async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("DATABASE_URL", "");
    vi.spyOn(console, "info").mockImplementation(() => {});
    store = createSubscriberStore(await createPgliteClient());
    outbox = [];
    const s = await store.upsertPending("a@example.com");
    const t = newToken();
    await store.issueConfirmToken(s.id, hashToken(t), new Date("2026-12-01T00:00:00Z"));
    await store.consumeConfirmToken(hashToken(t), new Date("2026-10-22T00:00:00Z"));
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("Sunday cron sends Oct 20, Monday manual send repeats nothing, next Sunday sends Oct 28", async () => {
    expect(await run(new Date("2026-10-25T05:00:00Z"))).toMatchObject({ reason: "sent", week: "2026-W43", items: 1 });
    expect(outbox.map((m) => m.text)).toEqual([expect.stringContaining("oct-20")]);

    expect(await run(new Date("2026-10-26T09:00:00Z"))).toMatchObject({ reason: "already-sent", week: "2026-W43" });
    expect(outbox).toHaveLength(1);

    expect(await run(new Date("2026-11-01T05:00:00Z"))).toMatchObject({ reason: "sent", week: "2026-W44", items: 1 });
    expect(outbox).toHaveLength(2);
    expect(outbox[1].text).toContain("oct-28");
    expect(outbox[1].text).not.toContain("oct-20");
  });

  it("a manual send before the first cron of a period takes that period's key, so the cron does not repeat it", async () => {
    // Saturday Oct 31: the last complete period is still Oct 18-24 (W43); Oct 28 waits for the Nov 1 run.
    expect(selectDigestItems(items, new Date("2026-10-31T12:00:00Z")).map((i) => i.slug)).toEqual(["oct-20"]);
    expect(buildDigestPreview(items, new Date("2026-10-31T12:00:00Z"), BASE)).toMatchObject({ week: "2026-W43", count: 1 });
  });
});
