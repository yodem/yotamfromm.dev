import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPgliteClient } from "../../src/lib/comments/pglite";
import { createStubMailer, type SentMail } from "../../src/lib/email";
import { createSubscriberStore, type SubscriberStore } from "../../src/lib/newsletter/store";
import { hashToken, newToken } from "../../src/lib/newsletter/tokens";
import { itemUrl, renderDigest, runDigest, selectDigestItems, weekKey } from "../../src/lib/newsletter/digest";
import { perRecipientSender } from "../../src/lib/newsletter/sender";
import type { Item } from "../../src/lib/schema";
// PGlite (WASM Postgres) cold-starts slowly when many test files load it in parallel.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });


const item = (over: Partial<Item>): Item => ({
  mode: "philosopher",
  type: "post",
  title: "כותרת",
  summary: "תקציר",
  category: "c",
  tags: [],
  lang: "he",
  status: "published",
  publishedAt: "2026-10-20",
  comments: true,
  sample: true,
  slug: "s",
  body: "",
  ...over,
});

const NOW = new Date("2026-10-25T05:00:00Z"); // a Sunday, the cron's day
const BASE = "https://site.example";

describe("digest selection", () => {
  it("takes items from the seven complete days before the run, across all three modes, newest first", () => {
    const items = [
      item({ slug: "dev", mode: "developer", publishedAt: "2026-10-18" }),
      item({ slug: "together", mode: "together", publishedAt: "2026-10-24" }),
      item({ slug: "phil", mode: "philosopher", publishedAt: "2026-10-22" }),
      item({ slug: "too-old", publishedAt: "2026-10-17" }),
      item({ slug: "run-day", publishedAt: "2026-10-25" }),
      item({ slug: "future", publishedAt: "2026-10-26" }),
    ];
    expect(selectDigestItems(items, NOW).map((i) => i.slug)).toEqual(["together", "phil", "dev"]);
  });

  it("an item dated on the run day goes out in the following week's digest, exactly once", () => {
    const runDay = [item({ slug: "run-day", publishedAt: "2026-10-25" })];
    expect(selectDigestItems(runDay, NOW)).toEqual([]);
    expect(selectDigestItems(runDay, new Date("2026-11-01T05:00:00Z")).map((i) => i.slug)).toEqual(["run-day"]);
    expect(selectDigestItems(runDay, new Date("2026-11-08T05:00:00Z"))).toEqual([]);
  });

  it("never includes a draft even if one is passed in", () => {
    expect(selectDigestItems([item({ status: "draft" })], NOW)).toEqual([]);
  });

  it("week keys are ISO weeks", () => {
    expect(weekKey(new Date("2026-10-25T05:00:00Z"))).toBe("2026-W43");
    expect(weekKey(new Date("2026-10-19T00:00:00Z"))).toBe("2026-W43");
    expect(weekKey(new Date("2027-01-01T00:00:00Z"))).toBe("2026-W53");
  });

  it("maps every mode and type to its planned route, with a trailing slash", () => {
    expect(itemUrl(BASE, item({ mode: "developer", type: "project", slug: "p" }))).toBe(`${BASE}/developer/projects/p/`);
    expect(itemUrl(BASE, item({ mode: "developer", type: "post", slug: "w" }))).toBe(`${BASE}/developer/blog/w/`);
    expect(itemUrl(BASE, item({ mode: "philosopher", type: "article", slug: "a" }))).toBe(`${BASE}/philosopher/articles/a/`);
    expect(itemUrl(BASE, item({ mode: "philosopher", type: "post", slug: "b" }))).toBe(`${BASE}/philosopher/posts/b/`);
    expect(itemUrl(BASE, item({ mode: "together", type: "post", slug: "c" }))).toBe(`${BASE}/together/posts/c/`);
  });
});

describe("digest email template", () => {
  const out = renderDigest([item({ title: 'a <b>"x"</b> & y', summary: "<script>alert(1)</script>" })], {
    baseUrl: BASE,
    unsubscribeUrl: "https://site.example/api/newsletter/unsubscribe/?token=t",
  });

  it("is a Hebrew RTL single-column mail with inline CSS (the shared layout)", () => {
    expect(out.html).toContain('lang="he"');
    expect(out.html).toContain('dir="rtl"');
    expect(out.html).toContain("max-width:560px");
    expect(out.html).not.toMatch(/<style|<link/);
  });

  it("escapes titles and summaries", () => {
    expect(out.html).not.toContain("<script>");
    expect(out.html).toContain("&lt;script&gt;");
    expect(out.html).toContain("a &lt;b&gt;&quot;x&quot;&lt;/b&gt; &amp; y");
  });

  it("carries the unsubscribe link in html and text", () => {
    expect(out.html).toContain("https://site.example/api/newsletter/unsubscribe/?token=t");
    expect(out.text).toContain("https://site.example/api/newsletter/unsubscribe/?token=t");
    expect(out.subject.length).toBeGreaterThan(0);
  });
});

describe("runDigest", () => {
  let store: SubscriberStore;
  let outbox: SentMail[];
  const run = (items: Item[], now = NOW) =>
    runDigest({ store, sender: perRecipientSender(createStubMailer(outbox), { secret: "s", baseUrl: BASE }), items, now, baseUrl: BASE });

  async function active(email: string) {
    const s = await store.upsertPending(email);
    const t = newToken();
    await store.issueConfirmToken(s.id, hashToken(t), new Date(NOW.getTime() + 86_400_000));
    await store.consumeConfirmToken(hashToken(t), NOW);
    return s;
  }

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

  it("an empty week sends nothing (stub outbox stays empty) and does not claim the week", async () => {
    await active("a@example.com");
    const r = await run([item({ publishedAt: "2026-09-01" })]);
    expect(r).toMatchObject({ sent: 0, reason: "empty" });
    expect(outbox).toHaveLength(0);
    expect(await store.getDigestRun(weekKey(NOW))).toBeNull();
  });

  it("sends once per week: a second run in the same week sends nothing", async () => {
    await active("a@example.com");
    await active("b@example.com");
    const items = [item({ slug: "new" })];
    expect(await run(items)).toMatchObject({ sent: 2, reason: "sent", week: "2026-W43" });
    expect(await run(items, new Date("2026-10-25T09:00:00Z"))).toMatchObject({ sent: 0, reason: "already-sent" });
    expect(outbox).toHaveLength(2);
  });

  it("concurrent runs still send once", async () => {
    await active("a@example.com");
    const items = [item({ slug: "new" })];
    const rs = await Promise.all([run(items), run(items), run(items)]);
    expect(rs.filter((r) => r.reason === "sent")).toHaveLength(1);
    expect(outbox).toHaveLength(1);
  });

  it("goes only to confirmed, unpaused subscribers, each with one-click unsubscribe headers", async () => {
    const a = await active("a@example.com");
    const b = await active("b@example.com");
    await store.upsertPending("pending@example.com");
    await store.setSubscriberPaused(b.id, true);
    await run([item({ slug: "new" })]);
    expect(outbox.map((m) => m.to)).toEqual([["a@example.com"]]);
    const h = outbox[0].headers ?? {};
    expect(h["List-Unsubscribe"]).toMatch(new RegExp(`^<${BASE}/api/newsletter/unsubscribe/\\?token=${a.id}\\.`));
    expect(h["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
    expect(outbox[0].html).toContain(`${BASE}/philosopher/posts/new/`);
  });

  it("the newsletter-wide pause sends nothing", async () => {
    await active("a@example.com");
    await store.setPaused(true);
    expect(await run([item({ slug: "new" })])).toMatchObject({ sent: 0, reason: "paused" });
    expect(outbox).toHaveLength(0);
  });
});
