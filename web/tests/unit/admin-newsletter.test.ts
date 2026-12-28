import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { makeCsrfToken } from "../../src/lib/csrf";
import { digestPeriod } from "../../src/lib/newsletter/digest";
import { ContentItem, type Item } from "../../src/lib/schema";
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

// Newsletter admin: subscriber counts (never addresses), pause/resume, this week's digest preview, send-now only with a key.
const session = vi.hoisted(() => ({ current: null as null | { user: { uid: string; githubId?: string; name?: string | null } } }));
vi.mock("@/lib/session", () => ({ getSession: async () => session.current }));
const published = vi.hoisted(() => ({ items: [] as unknown[] }));
vi.mock("@/lib/items", () => ({ getPublished: () => published.items, getItems: () => published.items, getItem: () => undefined }));

const ADMIN = { user: { uid: "stub:1001", githubId: "1001", name: "Yotam" } };
const SECRET = "e2e-stub-secret-not-for-production";
const g = globalThis as unknown as { __newsletterStore?: unknown; __mailOutbox?: unknown[] };
const DAY = 86_400_000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY).toISOString().slice(0, 10);
/** n = 2, 3, 4 → the last, second-last, third-last day of the current reporting period, whatever day the suite runs. */
const recent = (n: number) => new Date(Date.parse(`${digestPeriod(new Date()).to}T00:00:00Z`) - (n - 2) * DAY).toISOString().slice(0, 10);

const item = (slug: string, title: string, mode: Item["mode"], publishedAt: string): Item => ({
  ...ContentItem.parse({ mode, type: "post", title, category: "כללי", lang: "he", status: "published", publishedAt }),
  slug,
  body: "",
});

beforeEach(() => {
  vi.resetModules();
  delete g.__newsletterStore;
  delete g.__mailOutbox;
  vi.stubEnv("E2E_STUB", "1");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("ADMIN_GITHUB_ID", "1001");
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("RESEND_SEGMENT_ID", "");
  vi.stubEnv("DATABASE_URL", "");
  vi.stubEnv("SITE_URL", "http://localhost");
  vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("network must not be used"))));
  vi.spyOn(console, "info").mockImplementation(() => {});
  session.current = ADMIN;
  published.items = [];
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function store() {
  const { getNewsletterStore } = await import("@/lib/newsletter/store");
  return (await getNewsletterStore())!;
}
async function activeSubscriber(email: string) {
  const s = await store();
  const sub = await s.upsertPending(email);
  await s.issueConfirmToken(sub.id, `hash-${email}`, new Date(Date.now() + DAY));
  await s.consumeConfirmToken(`hash-${email}`, new Date());
  return sub;
}
function post(fields: Record<string, string>, headers: Record<string, string> = {}) {
  const form = new URLSearchParams({ csrf: makeCsrfToken(SECRET, ADMIN.user.uid), ...fields });
  return new Request("http://localhost/api/admin/newsletter/", {
    method: "POST",
    headers: { host: "localhost", origin: "http://localhost", "content-type": "application/x-www-form-urlencoded", ...headers },
    body: form.toString(),
  });
}
const page = async () => {
  const { default: Page } = await import("@/app/admin/newsletter/page");
  return renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
};

describe("digest preview", () => {
  it("with 0 new items says nothing will be sent and renders no email", async () => {
    const { buildDigestPreview } = await import("@/lib/newsletter/preview");
    published.items = [item("old", "ישן", "philosopher", daysAgo(30))];
    const p = buildDigestPreview(published.items as Item[], new Date(), "http://localhost");
    expect(p).toEqual({ count: 0, week: expect.stringMatching(/^\d{4}-W\d{2}$/) });
    const html = await page();
    expect(html).toContain("אין פריטים חדשים השבוע");
    expect(html).not.toContain("<iframe");
  });

  it("with N items renders the email HTML (all three modes) in a sandboxed iframe", async () => {
    published.items = [
      item("a", "כותרת ראשונה", "developer", recent(2)),
      item("b", "כותרת <שנייה>", "together", recent(3)),
      item("c", "כותרת שלישית", "philosopher", recent(4)),
    ];
    const { buildDigestPreview } = await import("@/lib/newsletter/preview");
    const p = buildDigestPreview(published.items as Item[], new Date(), "http://localhost");
    if (!("html" in p)) throw new Error("expected items");
    expect(p.count).toBe(3);
    expect(p.subject).toContain("כותרת שלישית ועוד 2");
    expect(p.html).toContain("כותרת ראשונה");
    expect(p.html).toContain("כותרת &lt;שנייה&gt;");
    expect(p.html).toContain("max-width:560px");
    const html = await page();
    expect(html).toMatch(/<iframe[^>]*sandbox=""/);
    expect(html).toMatch(/<iframe[^>]*title="[^"]+"/);
    expect(html).toContain("3 פריטים");
  });
});

describe("/admin/newsletter page", () => {
  it("shows counts but never an address", async () => {
    await activeSubscriber("reader@example.com");
    await (await store()).upsertPending("pending@example.com");
    const html = await page();
    expect(html).not.toContain("reader@example.com");
    expect(html).not.toContain("pending@example.com");
    expect(html).toMatch(/data-count="active"[^>]*>1</);
    expect(html).toMatch(/data-count="pending"[^>]*>1</);
  });

  it("send-now is disabled while RESEND_API_KEY is unset, and enabled with it", async () => {
    published.items = [item("a", "כותרת", "developer", recent(2))];
    expect(await page()).toMatch(/<button[^>]*value="send"[^>]*disabled=""/);
    vi.stubEnv("RESEND_API_KEY", "re_test_not_real");
    vi.resetModules();
    expect(await page()).not.toMatch(/<button[^>]*value="send"[^>]*disabled/);
  });
});

describe("POST /api/admin/newsletter", () => {
  it("pause and resume flip the newsletter-wide pause and redirect back", async () => {
    const { POST } = await import("@/app/api/admin/newsletter/route");
    const res = await POST(post({ intent: "pause" }));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/admin/newsletter/?done=paused");
    expect(await (await store()).isPaused()).toBe(true);
    expect(await page()).toContain("הניוזלטר מושהה");
    await POST(post({ intent: "resume" }));
    expect(await (await store()).isPaused()).toBe(false);
  });

  it("refuses a missing CSRF token, a cross-site origin and an unknown intent", async () => {
    const { POST } = await import("@/app/api/admin/newsletter/route");
    expect((await POST(post({ intent: "pause", csrf: "" }))).status).toBe(403);
    expect((await POST(post({ intent: "pause" }, { origin: "https://evil.example" }))).status).toBe(403);
    expect((await POST(post({ intent: "drop-table" }))).status).toBe(400);
    expect(await (await store()).isPaused()).toBe(false);
  });

  it("send-now without RESEND_API_KEY is refused and sends nothing, even through the stub", async () => {
    published.items = [item("a", "כותרת", "developer", recent(2))];
    await activeSubscriber("reader@example.com");
    const { POST } = await import("@/app/api/admin/newsletter/route");
    const res = await POST(post({ intent: "send" }));
    expect(res.status).toBe(409);
    expect(g.__mailOutbox ?? []).toHaveLength(0);
    expect(await (await store()).getDigestRun(digestPeriod(new Date()).key)).toBeNull();
  });

  it("send-now with a key goes through runDigest: once per week, and the second click sends nothing", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_not_real");
    vi.stubEnv("NEWSLETTER_LIVE", "1"); // a live-mode send to subscribers
    const fetchMock = vi.fn(async () => Response.json({ id: "x" }));
    vi.stubGlobal("fetch", fetchMock);
    published.items = [item("a", "כותרת", "developer", recent(2))];
    await activeSubscriber("reader@example.com");
    const { POST } = await import("@/app/api/admin/newsletter/route");
    const first = await POST(post({ intent: "send" }));
    expect(first.status).toBe(303);
    expect(first.headers.get("location")).toBe("/admin/newsletter/?done=sent");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const second = await POST(post({ intent: "send" }));
    expect(second.headers.get("location")).toBe("/admin/newsletter/?done=already-sent");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
