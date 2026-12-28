import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Item } from "../../src/lib/schema";
// PGlite (WASM Postgres) cold-starts slowly when many test files load it in parallel.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });


// The cron route reads published items through getPublished(); give it a fixed, sample-only list.
const published: Item[] = [];
vi.mock("@/lib/items", () => ({ getPublished: () => published }));

const g = globalThis as unknown as { __newsletterStore?: unknown; __mailOutbox?: unknown[] };

beforeEach(() => {
  vi.resetModules();
  delete g.__newsletterStore;
  delete g.__mailOutbox;
  published.length = 0;
  vi.stubEnv("E2E_STUB", "1");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("RESEND_SEGMENT_ID", "");
  vi.stubEnv("DATABASE_URL", "");
  vi.stubEnv("CRON_SECRET", "cron-test-secret");
  vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("network must not be used"))));
  vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const call = (auth?: string) =>
  new Request("http://localhost/api/cron/digest/", { headers: auth ? { authorization: auth } : {} });

describe("GET /api/cron/digest", () => {
  it("refuses without the bearer secret", async () => {
    const { GET } = await import("../../src/app/api/cron/digest/route");
    expect((await GET(call())).status).toBe(401);
    expect((await GET(call("Bearer wrong"))).status).toBe(401);
  });

  it("never runs open: no CRON_SECRET → 503", async () => {
    vi.stubEnv("CRON_SECRET", "");
    const { GET } = await import("../../src/app/api/cron/digest/route");
    expect((await GET(call("Bearer "))).status).toBe(503);
  });

  it("an empty week answers 200 with 0 sends", async () => {
    const { GET } = await import("../../src/app/api/cron/digest/route");
    const res = await GET(call("Bearer cron-test-secret"));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ sent: 0, reason: "empty" });
  });

  it("sends this week's items to confirmed subscribers once, then reports already-sent", async () => {
    // A date in the current reporting period (the last complete Sunday-Saturday week), whatever day the suite runs.
    const { digestPeriod } = await import("../../src/lib/newsletter/digest");
    const yesterday = digestPeriod(new Date()).to;
    published.push({
      mode: "together", type: "post", title: "פריט לדוגמה", summary: "", category: "c", tags: [], lang: "he",
      status: "published", publishedAt: yesterday, comments: true, sample: true, slug: "sample-item", body: "",
    });
    const { getNewsletterStore } = await import("../../src/lib/newsletter/store");
    const { hashToken, newToken } = await import("../../src/lib/newsletter/tokens");
    const store = (await getNewsletterStore())!;
    const s = await store.upsertPending("a@example.com");
    const t = newToken();
    await store.issueConfirmToken(s.id, hashToken(t), new Date(Date.now() + 3_600_000));
    await store.consumeConfirmToken(hashToken(t), new Date());

    const { GET } = await import("../../src/app/api/cron/digest/route");
    const first = await GET(call("Bearer cron-test-secret"));
    expect(await first.json()).toMatchObject({ sent: 1, reason: "sent" });
    const second = await GET(call("Bearer cron-test-secret"));
    expect(await second.json()).toMatchObject({ sent: 0, reason: "already-sent" });
    const { stubOutbox } = await import("../../src/lib/email");
    expect(stubOutbox()).toHaveLength(1);
  });
});

describe("vercel.json", () => {
  it("schedules the digest weekly on the signed endpoint", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, "../../vercel.json"), "utf8")) as {
      crons: { path: string; schedule: string }[];
    };
    const cron = cfg.crons.find((c) => c.path.startsWith("/api/cron/digest"));
    expect(cron).toBeTruthy();
    const [min, hour, dom, mon, dow] = cron!.schedule.split(" ");
    expect([min, hour].every((f) => /^\d+$/.test(f))).toBe(true);
    expect([dom, mon]).toEqual(["*", "*"]);
    expect(dow).toMatch(/^[0-6]$/);
  });

  it("review HIGH: a run the provider refused for everyone answers 502 'failed', not 'sent'", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key_not_real"); // not real; fetch is mocked and refuses
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
    const { digestPeriod } = await import("../../src/lib/newsletter/digest");
    published.push({
      mode: "together", type: "post", title: "פריט לדוגמה", summary: "", category: "c", tags: [], lang: "he",
      status: "published", publishedAt: digestPeriod(new Date()).to, comments: true, sample: true, slug: "sample-item", body: "",
    });
    const { getNewsletterStore } = await import("../../src/lib/newsletter/store");
    const { hashToken, newToken } = await import("../../src/lib/newsletter/tokens");
    const store = (await getNewsletterStore())!;
    const s = await store.upsertPending("a@example.com");
    const t = newToken();
    await store.issueConfirmToken(s.id, hashToken(t), new Date(Date.now() + 3_600_000));
    await store.consumeConfirmToken(hashToken(t), new Date());

    const { GET } = await import("../../src/app/api/cron/digest/route");
    const res = await GET(call("Bearer cron-test-secret"));
    expect(res.status).toBe(502);
    expect(await res.json()).toMatchObject({ sent: 0, recipients: 1, reason: "failed" });
    expect(await store.getDigestRun(digestPeriod(new Date()).key)).toMatchObject({ finished: false });
  });
});
