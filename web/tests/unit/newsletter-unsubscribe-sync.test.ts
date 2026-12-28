import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPgliteClient } from "../../src/lib/comments/pglite";
import { runDigest } from "../../src/lib/newsletter/digest";
import { getDigestSender, unsubscribeUrl } from "../../src/lib/newsletter/sender";
import { unsubscribe } from "../../src/lib/newsletter/service";
import { createSubscriberStore, type SubscriberStore } from "../../src/lib/newsletter/store";
import { hashToken, newToken } from "../../src/lib/newsletter/tokens";
import type { Item } from "../../src/lib/schema";
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

// Review regression (2026-10-23, HIGH): an unsubscribe whose provider sync fails, or a paused subscriber the provider
// never heard about, must not be mailed. Digests go to DB-derived recipients only, so the provider list cannot
// override the database. The key below is not real and fetch is mocked: no request leaves.

const NOW = new Date("2026-10-25T05:00:00Z");
const BASE = "https://site.example";
const SECRET = "test-secret";
const items: Item[] = [
  {
    mode: "together", type: "post", title: "כותרת", summary: "תקציר", category: "c", tags: [], lang: "he",
    status: "published", publishedAt: "2026-10-20", comments: true, sample: true, slug: "new", body: "",
  },
];

let store: SubscriberStore;
async function active(email: string) {
  const s = await store.upsertPending(email);
  const t = newToken();
  await store.issueConfirmToken(s.id, hashToken(t), new Date(NOW.getTime() + 86_400_000));
  await store.consumeConfirmToken(hashToken(t), NOW);
  return s;
}

beforeEach(async () => {
  vi.stubEnv("RESEND_API_KEY", "re_test_key_not_real");
  vi.stubEnv("NEWSLETTER_LIVE", "1"); // these tests exercise live-mode sends to subscribers
  vi.stubEnv("RESEND_SEGMENT_ID", "seg_test"); // a segment is configured: the old code broadcast to it
  vi.stubEnv("DATABASE_URL", "");
  vi.spyOn(console, "info").mockImplementation(() => {});
  store = createSubscriberStore(await createPgliteClient());
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("review HIGH: unsubscribed and paused addresses are never mailed, whatever the provider list says", () => {
  it("an unsubscribe whose provider sync fails still keeps that address out of the next digest", async () => {
    const fetchMock = vi.fn(async (url: string) =>
      url.includes("/contacts") ? new Response("{}", { status: 500 }) : new Response(JSON.stringify({ id: "e" }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await active("stay@example.com");
    const leaving = await active("leave@example.com");
    const paused = await active("paused@example.com");
    await store.setSubscriberPaused(paused.id, true);

    const token = new URL(unsubscribeUrl(BASE, SECRET, leaving.id)).searchParams.get("token");
    const sender = getDigestSender({ secret: SECRET, baseUrl: BASE });
    expect(await unsubscribe({ store, sender, secret: SECRET }, token)).toBe(true);

    const r = await runDigest({ store, sender: getDigestSender({ secret: SECRET, baseUrl: BASE })!, items, now: NOW, baseUrl: BASE });
    expect(r).toMatchObject({ reason: "sent", sent: 1, recipients: 1 });
    const calls = fetchMock.mock.calls as unknown as [string, RequestInit][];
    expect(calls.some(([u]) => u.endsWith("/broadcasts"))).toBe(false);
    const mailed = calls.filter(([u]) => u.endsWith("/emails")).map(([, init]) => JSON.parse(String(init.body)).to);
    expect(mailed).toEqual([["stay@example.com"]]);
  });
});
