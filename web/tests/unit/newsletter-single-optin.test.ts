import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { makeCsrfToken } from "../../src/lib/csrf";
import type { Mailer, SentMail } from "../../src/lib/email";
import type { Item } from "../../src/lib/schema";
import he from "../../messages/he.json";
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

// Single opt-in (Yotam, 2026-11-19): submitting the form subscribes at once and sends one designed welcome mail.
// No confirmation mails, no reminders. Everything runs against PGlite and the stub mailer.
const session = vi.hoisted(() => ({ current: null as null | { user: { uid: string; githubId?: string; name?: string | null } } }));
vi.mock("@/lib/session", () => ({ getSession: async () => session.current }));
vi.mock("@/lib/items", () => ({ getPublished: () => [], getItems: () => [], getItem: () => undefined }));

const ADMIN = { user: { uid: "stub:1001", githubId: "1001", name: "Yotam" } };
const SECRET = "e2e-stub-secret-not-for-production";
const BASE = "https://yotamfromm.dev";
const g = globalThis as unknown as { __newsletterStore?: unknown; __mailOutbox?: SentMail[]; __subscribeHits?: unknown };

beforeEach(() => {
  vi.resetModules();
  delete g.__newsletterStore;
  delete g.__mailOutbox;
  delete g.__subscribeHits;
  vi.stubEnv("E2E_STUB", "1");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("ADMIN_GITHUB_ID", "1001");
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("RESEND_SEGMENT_ID", "");
  vi.stubEnv("DATABASE_URL", "");
  vi.stubEnv("SITE_URL", "http://localhost");
  vi.stubEnv("NEWSLETTER_LIVE", "");
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(new Response(JSON.stringify({ id: "m1" }), { status: 200 }))));
  vi.spyOn(console, "info").mockImplementation(() => {});
  session.current = ADMIN;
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
function fakeMailer() {
  const sent: SentMail[] = [];
  const mailer = { kind: "stub", send: async (m: SentMail) => (sent.push(m), true) } as unknown as Mailer;
  return { sent, mailer };
}
const item = (over: Partial<Item> = {}): Item => ({
  mode: "philosopher", type: "post", slug: "phil-one", title: "כותרת פילוסוף", summary: "תקציר פילוסוף", category: "כללי", tags: [], lang: "he",
  status: "published", publishedAt: "2026-11-17", comments: true, sample: true, body: "מילים", ...over,
});
const ITEMS: Item[] = [
  item({ slug: "phil-old", title: "פילוסוף ישן", summary: "ישן", publishedAt: "2026-11-01" }),
  item(),
  item({ mode: "together", slug: "tog", title: "כותרת יחד", summary: "תקציר יחד" }),
  item({ mode: "developer", slug: "dev", title: "Developer headline", summary: "Developer summary", lang: "en", type: "project" }),
];
const deps = async (mailer: Mailer) => ({ store: await store(), mailer, baseUrl: BASE, secret: SECRET, items: ITEMS });
const subscribeReq = (email: string, ip = "198.51.100.1") =>
  new Request("http://localhost/api/newsletter/subscribe/", {
    method: "POST",
    headers: { host: "localhost", origin: "http://localhost", "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify({ email }),
  });
function post(fields: Record<string, string>) {
  const form = new URLSearchParams({ csrf: makeCsrfToken(SECRET, ADMIN.user.uid), ...fields });
  return new Request("http://localhost/api/admin/newsletter/", {
    method: "POST",
    headers: { host: "localhost", origin: "http://localhost", "content-type": "application/x-www-form-urlencoded" },
    body: form.toString(),
  });
}
const page = async (sp: Record<string, string> = {}) => {
  const { default: Page } = await import("@/app/admin/newsletter/page");
  return renderToStaticMarkup(await Page({ searchParams: Promise.resolve(sp) }));
};
const outbox = async () => (await import("@/lib/email")).stubOutbox();

describe("subscribe (single opt-in)", () => {
  it("makes the address active and sends exactly one welcome mail", async () => {
    const { subscribe } = await import("@/lib/newsletter/service");
    const { sent, mailer } = fakeMailer();
    expect(await subscribe(await deps(mailer), "New@Example.com")).toBe("welcomed");
    const s = await store();
    expect((await s.listRecipients()).map((r) => r.email)).toEqual(["new@example.com"]);
    expect(await s.counts()).toMatchObject({ active: 1, pending: 0 });
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toEqual(["new@example.com"]);
    expect(sent[0].subject).toBe("[localhost] " + he.notify.welcome.event);
    expect(sent[0].idempotencyKey).toMatch(/^welcome-\d+$/);
    expect(sent[0].headers?.["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
    expect(sent[0].text).not.toContain("/api/newsletter/confirm/");
  });

  it("a second subscribe of the same address sends nothing and the route answers the same", async () => {
    const { POST } = await import("@/app/api/newsletter/subscribe/route");
    const first = await POST(subscribeReq("same@example.com", "198.51.100.10"));
    const second = await POST(subscribeReq("same@example.com", "198.51.100.11"));
    expect(second.status).toBe(first.status);
    expect(await second.json()).toEqual(await first.json());
    expect(await outbox()).toHaveLength(1);
  });

  describe("an address that unsubscribed", () => {
    async function gone(email: string) {
      const { subscribe } = await import("@/lib/newsletter/service");
      const { sent, mailer } = fakeMailer();
      const d = await deps(mailer);
      await subscribe(d, email);
      const s = await store();
      const id = (await s.listRecipients())[0].id;
      await s.unsubscribe(id);
      sent.length = 0;
      return { subscribe, sent, d, s, id };
    }

    it("stays unsubscribed after a form submit and gets exactly one rejoin mail", async () => {
      const { subscribe, sent, d, s, id } = await gone("back@example.com");
      expect(await subscribe(d, "back@example.com")).toBe("rejoin-sent");
      expect(await s.listRecipients()).toEqual([]);
      expect(sent).toHaveLength(1);
      expect(sent[0].to).toEqual(["back@example.com"]);
      expect(sent[0].subject).toBe("[localhost] " + he.notify.rejoin.event);
      expect(sent[0].text).toContain(he.notify.rejoin.lead);
      expect(sent[0].text).toContain(`${BASE}/api/newsletter/confirm/?token=`);
      expect(sent[0].html).toContain(he.notify.rejoin.cta);
      expect((await s.get(id))?.status).not.toBe("active");
    });

    it("a second submit within 24h, even a third after the row turned pending, sends nothing", async () => {
      const { subscribe, sent, d, s, id } = await gone("cap@example.com");
      expect(await subscribe(d, "cap@example.com")).toBe("rejoin-sent");
      expect(await subscribe(d, "cap@example.com")).toBe("rejoin-capped");
      expect(await subscribe(d, "cap@example.com")).toBe("rejoin-capped");
      expect(sent).toHaveLength(1);
      expect((await s.get(id))?.status).toBe("pending");
      expect(await s.listRecipients()).toEqual([]);
      // after the window a new request is allowed again
      const later = { ...d, now: new Date(Date.now() + 25 * 3_600_000) };
      expect(await subscribe(later, "cap@example.com")).toBe("rejoin-sent");
      expect(sent).toHaveLength(2);
    });

    it("the route answers the same for them as for a new address", async () => {
      const { POST } = await import("@/app/api/newsletter/subscribe/route");
      const fresh = await POST(subscribeReq("fresh@example.com", "198.51.100.20"));
      const s = await store();
      const u = (await s.activate("left@example.com")).subscriber;
      await s.unsubscribe(u.id);
      const rejoin = await POST(subscribeReq("left@example.com", "198.51.100.21"));
      expect(rejoin.status).toBe(fresh.status);
      expect(await rejoin.json()).toEqual(await fresh.json());
      expect((await s.get(u.id))?.status).toBe("pending");
    });

    it("clicking the rejoin link makes them active, with no welcome mail", async () => {
      const { subscribe, sent, d, s, id } = await gone("click@example.com");
      await subscribe(d, "click@example.com");
      const token = /token=([A-Za-z0-9_-]{43})/.exec(sent[0].text)![1];
      const { confirm } = await import("@/lib/newsletter/service");
      expect(await confirm({ store: s, now: new Date() }, token)).toEqual({ ok: true, subscriberId: id });
      expect((await s.get(id))?.status).toBe("active");
      expect((await s.listRecipients()).map((r) => r.email)).toEqual(["click@example.com"]);
      expect(sent).toHaveLength(1);
      expect(await confirm({ store: s, now: new Date() }, token)).toMatchObject({ ok: false });
    });

    it("a rejoin link does nothing once they unsubscribe again", async () => {
      const { subscribe, sent, d, s, id } = await gone("again@example.com");
      await subscribe(d, "again@example.com");
      const token = /token=([A-Za-z0-9_-]{43})/.exec(sent[0].text)![1];
      await s.unsubscribe(id);
      const { confirm } = await import("@/lib/newsletter/service");
      expect(await confirm({ store: s, now: new Date() }, token)).toMatchObject({ ok: false });
      expect((await s.get(id))?.status).toBe("unsubscribed");
    });

    it("activate-pending skips a rejoin-pending row", async () => {
      const { subscribe, d, s, id } = await gone("rp@example.com");
      await subscribe(d, "rp@example.com");
      await s.upsertPending("plain@example.com");
      const rows = await s.activatePendingBatch(25);
      expect(rows.map((r) => r.email)).toEqual(["plain@example.com"]);
      expect((await s.get(id))?.status).toBe("pending");
    });
  });

  it("a refused welcome mail still leaves the address subscribed", async () => {
    const { subscribe } = await import("@/lib/newsletter/service");
    const mailer = { kind: "stub", send: async () => false } as unknown as Mailer;
    expect(await subscribe(await deps(mailer), "x@example.com")).toBe("mail-failed");
    expect((await (await store()).listRecipients()).map((r) => r.email)).toEqual(["x@example.com"]);
  });

  it("the rejoin mail carries the signed unsubscribe link in its footer and both List-Unsubscribe headers", async () => {
    const { subscribe } = await import("@/lib/newsletter/service");
    const { sent, mailer } = fakeMailer();
    const d = await deps(mailer);
    const s = await store();
    const u = (await s.activate("rj@example.com")).subscriber;
    await s.unsubscribe(u.id);
    expect(await subscribe(d, "rj@example.com")).toBe("rejoin-sent");
    expect(sent[0].text).toMatch(/api\/newsletter\/unsubscribe\/\?token=/);
    expect(sent[0].html).toMatch(/api\/newsletter\/unsubscribe\/\?token=/);
    expect(sent[0].headers?.["List-Unsubscribe"]).toMatch(/^<.*unsubscribe.*>$/);
    expect(sent[0].headers?.["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
  });

  it("a paused subscriber who subscribes again stays paused and gets nothing", async () => {
    const { subscribe } = await import("@/lib/newsletter/service");
    const { sent, mailer } = fakeMailer();
    const d = await deps(mailer);
    await subscribe(d, "p@example.com");
    const s = await store();
    await s.setSubscriberPaused((await s.listRecipients())[0].id, true);
    expect(await subscribe(d, "p@example.com")).toBe("already-active");
    expect(await s.listRecipients()).toEqual([]);
    expect(sent).toHaveLength(1);
  });
});

describe("POST /api/admin/newsletter activate-pending", () => {
  async function seed() {
    const s = await store();
    await s.upsertPending("p1@example.com");
    await s.upsertPending("p2@example.com");
    await s.activate("active@example.com");
    const u = (await s.activate("gone@example.com")).subscriber;
    await s.unsubscribe(u.id);
    return s;
  }

  it("activates every pending subscriber and sends each one welcome, nobody else", async () => {
    const s = await seed();
    vi.stubEnv("NEWSLETTER_LIVE", "1");
    vi.stubEnv("RESEND_API_KEY", "re_test_not_real");
    const { POST } = await import("@/app/api/admin/newsletter/route");
    const res = await POST(post({ intent: "activate-pending" }));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/admin/newsletter/?done=activated&n=2&w=2&left=0");
    expect(await s.counts()).toMatchObject({ pending: 0, active: 3, unsubscribed: 1 });
    expect(fetch).toHaveBeenCalledTimes(2);
    const bodies = vi.mocked(fetch).mock.calls.map((c) => JSON.parse(String((c[1] as RequestInit).body)) as { to: string[]; subject: string });
    expect(bodies.map((b) => b.to[0]).sort()).toEqual(["p1@example.com", "p2@example.com"]);
    expect(bodies.every((b) => b.subject.includes(he.notify.welcome.event))).toBe(true);
    expect((await POST(post({ intent: "activate-pending" }))).headers.get("location")).toBe("/admin/newsletter/?done=activated&n=0&w=0&left=0");
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(vi.mocked(console.info).mock.calls.flat().join(" ")).not.toContain("@");
  });

  it("a refused welcome leaves the row active, is logged by id only and is never retried", async () => {
    const s = await store();
    await s.upsertPending("p1@example.com");
    await s.upsertPending("p2@example.com");
    vi.stubEnv("NEWSLETTER_LIVE", "1");
    vi.stubEnv("RESEND_API_KEY", "re_test_not_real");
    vi.mocked(fetch).mockImplementation(() => Promise.resolve(new Response("{}", { status: 500 })));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { POST } = await import("@/app/api/admin/newsletter/route");
    const res = await POST(post({ intent: "activate-pending" }));
    expect(res.headers.get("location")).toBe("/admin/newsletter/?done=activated&n=2&w=0&left=0");
    expect(await s.counts()).toMatchObject({ pending: 0, active: 2 });
    const logged = warn.mock.calls.flat().join(" ");
    expect(logged).toContain("welcome failed");
    expect(logged).not.toContain("@");
    expect(await page()).not.toContain("send-welcomes");
    expect((await POST(post({ intent: "send-welcomes" }))).status).toBe(400); // retired intent
  });

  it("welcomes in batches of 25: 30 eligible rows take two clicks; paused and rejoin-pending rows are never counted or activated", async () => {
    const s = await store();
    for (let i = 0; i < 30; i++) await s.upsertPending(`m${String(i).padStart(2, "0")}@example.com`);
    const pz = await s.upsertPending("paused@example.com");
    await s.setSubscriberPaused(pz.id, true);
    const gone = (await s.activate("rejoin@example.com")).subscriber;
    await s.unsubscribe(gone.id);
    await s.upsertPending("rejoin@example.com");
    vi.stubEnv("NEWSLETTER_LIVE", "1");
    vi.stubEnv("RESEND_API_KEY", "re_test_not_real");
    expect(await s.countActivatable()).toBe(30);
    const { POST } = await import("@/app/api/admin/newsletter/route");
    expect((await POST(post({ intent: "activate-pending" }))).headers.get("location")).toBe("/admin/newsletter/?done=activated&n=25&w=25&left=5");
    expect(fetch).toHaveBeenCalledTimes(25);
    expect(await page({ done: "activated", n: "25", w: "25", left: "5" })).toContain("נותרו: 5 · לחצו שוב");
    expect((await POST(post({ intent: "activate-pending" }))).headers.get("location")).toBe("/admin/newsletter/?done=activated&n=5&w=5&left=0");
    expect(fetch).toHaveBeenCalledTimes(30);
    expect(await page({ done: "activated", n: "5", w: "5", left: "0" })).not.toContain("נותרו");
    expect((await s.get(pz.id))?.status).toBe("pending");
    expect((await s.get(gone.id))?.status).toBe("pending");
    expect((await s.counts()).pending).toBe(2);
    expect((await POST(post({ intent: "activate-pending" }))).headers.get("location")).toBe("/admin/newsletter/?done=activated&n=0&w=0&left=0");
    expect(fetch).toHaveBeenCalledTimes(30);
  });

  it("a rendering error after activation still answers 202, leaves the address active and logs by id only", async () => {
    vi.doMock("@/lib/newsletter/welcome-mail", () => ({
      renderWelcomeMail: () => {
        throw new Error("render boom user@example.com");
      },
    }));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { POST } = await import("@/app/api/newsletter/subscribe/route");
    const first = await POST(subscribeReq("boom@example.com", "198.51.100.40"));
    expect(first.status).toBe(202);
    const s = await store();
    expect((await s.listRecipients()).map((r) => r.email)).toEqual(["boom@example.com"]);
    const logged = warn.mock.calls.flat().join(" ");
    expect(logged).toMatch(/welcome failed for subscriber \d+/);
    expect(logged).not.toContain("@");
    vi.doUnmock("@/lib/newsletter/welcome-mail");
  });

  it("a row unsubscribed or paused between activation and its welcome is not mailed", async () => {
    const { deliverWelcome } = await import("@/lib/newsletter/service");
    const s = await store();
    const a = (await s.activate("late-left@example.com")).subscriber;
    const b = (await s.activate("late-paused@example.com")).subscriber;
    const c = (await s.activate("stays@example.com")).subscriber;
    await s.unsubscribe(a.id);
    await s.setSubscriberPaused(b.id, true);
    const { sent, mailer } = fakeMailer();
    const d = await deps(mailer);
    expect(await deliverWelcome(d, a)).toBe(false);
    expect(await deliverWelcome(d, b)).toBe(false);
    expect(sent).toHaveLength(0);
    expect(await deliverWelcome(d, c)).toBe(true);
    expect(sent.map((m) => m.to[0])).toEqual(["stays@example.com"]);
  });

  it("is refused with 409 not_live while NEWSLETTER_LIVE is unset, and activates nobody", async () => {
    const s = await seed();
    vi.stubEnv("RESEND_API_KEY", "re_test_not_real");
    const { POST } = await import("@/app/api/admin/newsletter/route");
    const res = await POST(post({ intent: "activate-pending" }));
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: "not_live" });
    expect((await s.counts()).pending).toBe(2);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("is refused with 409 mail_not_configured when live without a key", async () => {
    await seed();
    vi.stubEnv("NEWSLETTER_LIVE", "1");
    const { POST } = await import("@/app/api/admin/newsletter/route");
    const res = await POST(post({ intent: "activate-pending" }));
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: "mail_not_configured" });
  });

  it("refuses the retired resend-pending intent, and a bad csrf token", async () => {
    await seed();
    const { POST } = await import("@/app/api/admin/newsletter/route");
    expect((await POST(post({ intent: "resend-pending" }))).status).toBe(400);
    expect((await POST(post({ intent: "activate-pending", csrf: "bad" }))).status).toBe(403);
  });
});

describe("/admin/newsletter page activate-pending control", () => {
  it("hides the button when not live and shows only the go-live note", async () => {
    const s = await store();
    await s.upsertPending("p@example.com");
    const html = await page();
    expect(html).not.toContain('value="activate-pending"');
    expect(html).toContain("NEWSLETTER_LIVE=1");
  });

  it("shows the button with the pending count and the note when live; nothing when none are pending", async () => {
    const s = await store();
    vi.stubEnv("NEWSLETTER_LIVE", "1");
    vi.stubEnv("RESEND_API_KEY", "re_test_not_real");
    expect(await page()).not.toContain('value="activate-pending"');
    await s.upsertPending("a@example.com");
    await s.upsertPending("b@example.com");
    const html = await page();
    expect(html).toContain('value="activate-pending"');
    expect(html).toContain("אישור הממתינים (2)");
    const pz = await s.upsertPending("pz@example.com");
    await s.setSubscriberPaused(pz.id, true);
    const gone = (await s.activate("gone2@example.com")).subscriber;
    await s.unsubscribe(gone.id);
    await s.upsertPending("gone2@example.com"); // rejoin-pending
    const html2 = await page();
    expect(html2).toContain("אישור הממתינים (2)"); // eligible only, not counts.pending (4)
    expect(html).toContain("כל ממתין יקבל מייל קבלת פנים ויתחיל לקבל את התקציר השבועי.");
    expect(html).not.toContain("resend-pending");
  });

  it("shows the activated count after the click", async () => {
    expect(await page({ done: "activated", n: "7" })).toContain("אושרו: 7");
  });
});

describe("the welcome mail", () => {
  const render = async (items: Item[] = ITEMS) => {
    const { renderWelcomeMail } = await import("@/lib/newsletter/welcome-mail");
    return renderWelcomeMail({ baseUrl: BASE, unsubscribeUrl: `${BASE}/api/newsletter/unsubscribe/?token=1.abc`, items, now: new Date("2026-11-19T10:00:00Z") });
  };
  const visible = (html: string) => html.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&");

  it("has the heading, the thank-you, the weekly promise, the approved intro and the footer", async () => {
    const { html } = await render();
    const w = he.notify.welcome;
    expect(w.heading).toBe("ברוכים הבאים");
    for (const s of [w.heading, w.thanks, w.schedule, he.notify.digest.footer, he.notify.digest.unsubscribe]) expect(visible(html)).toContain(s);
    expect(visible(html).replace(/\s+/g, " ")).toContain(he.notify.digest.intro);
    expect(html).toContain("/media/me/yotam.webp");
  });

  it("picks each mode's newest item by the site's order: a later series part wins a same-day tie", async () => {
    const { text } = await render([
      item({ slug: "aaa-part-1", title: "חלק ראשון", publishedAt: "2026-11-17", series: { slug: "s", order: 1 } }),
      item({ slug: "zzz-part-2", title: "חלק שני", publishedAt: "2026-11-17", series: { slug: "s", order: 2 } }),
    ]);
    expect(text).toContain("חלק שני");
    expect(text).not.toContain("חלק ראשון");
  });

  it("has three mode doors, each with its name, one-line description, newest item and section link", async () => {
    const { html } = await render();
    const text = visible(html);
    expect(html).toContain(">פילוסוף</h2>");
    expect(html).toContain(">יחד</h2>");
    expect(html).toContain(">Developer</h2>");
    expect(text).toContain(he.home.doors.philosopher.short);
    expect(text).toContain(he.home.doors.together.short);
    // newest philosopher item only
    expect(html).toContain("כותרת פילוסוף");
    expect(html).not.toContain("פילוסוף ישן");
    expect(html).toContain("תקציר פילוסוף");
    expect(html).toContain(`${BASE}/philosopher/posts/phil-one/`);
    expect(html).toContain(`${BASE}/together/posts/tog/`);
    expect(html).toContain(`${BASE}/developer/projects/dev/`);
    for (const page of ["philosopher", "together", "developer"]) expect(html).toContain(`href="${BASE}/${page}/"`);
    expect(text).toContain("לכל הפוסטים בפילוסוף");
    expect(text).toContain("לכל הפוסטים ביחד");
    expect(text).toContain("All Developer posts");
    expect(html).toMatch(/<h2 dir="ltr" lang="en"[^>]*>Developer<\/h2>/);
  });

  it("still renders every door when a mode has nothing published", async () => {
    const { html, text } = await render([]);
    expect(html.match(/<h2[ >]/g)).toHaveLength(3);
    expect(text).toContain(`${BASE}/together/`);
  });

  it("carries the unsubscribe link, max-width:560px, no logical CSS properties and no <style>", async () => {
    const { html } = await render();
    expect(html).toContain(`href="${BASE}/api/newsletter/unsubscribe/?token=1.abc"`);
    expect(html).toContain("max-width:560px");
    expect(html).not.toMatch(/padding-block|padding-inline|margin-block|margin-inline|border-block|border-inline|inset-block|inset-inline|max-inline-size|min-inline-size|inline-size|block-size/);
    expect(html).not.toMatch(/<style/i);
  });

  it("the text twin carries every link and the same content", async () => {
    const { html, text } = await render();
    const w = he.notify.welcome;
    for (const s of [w.heading, w.thanks, w.schedule, he.notify.digest.intro, "כותרת פילוסוף", "תקציר פילוסוף", "Developer headline"]) expect(text).toContain(s);
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&")).filter((h) => !h.endsWith("/") || h !== `${BASE}/`);
    for (const h of hrefs) expect(text).toContain(h);
    expect(text).toContain(`${he.notify.digest.unsubscribe}: ${BASE}/api/newsletter/unsubscribe/?token=1.abc`);
  });

  it("escapes item text", async () => {
    const { html } = await render([item({ title: "<script>alert(1)</script>" })]);
    expect(html).not.toContain("<script>");
  });
});
