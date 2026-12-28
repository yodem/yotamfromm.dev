import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

// Threaded comments end to end against the PGlite store (the Neon stand-in): depth-4 flattening, placeholders for
// removed comments, the author badge, and reply mail only to a confirmed, opted-in address.
const session = vi.hoisted(() => ({ current: null as null | { user: { uid: string; githubId?: string; name?: string | null } } }));
vi.mock("@/lib/session", () => ({ getSession: async () => session.current }));
vi.mock("@/lib/items", () => ({
  getItem: (mode: string, slug: string) => ({ mode, slug, type: "post", comments: true, title: "המחיר האמיתי" }),
}));
const afterTasks: Array<() => unknown> = [];
vi.mock("next/server", () => ({ after: (fn: () => unknown) => void afterTasks.push(fn) }));

const g = globalThis as unknown as { __commentStore?: unknown; __mailOutbox?: unknown[] };
const SECRET = "e2e-stub-secret-not-for-production";
const MODE = "philosopher";
const SLUG = "two-are-better";
let ipN = 0;

beforeEach(() => {
  vi.resetModules();
  delete g.__commentStore;
  g.__mailOutbox = [];
  afterTasks.length = 0;
  ipN = 0;
  session.current = null;
  vi.stubEnv("E2E_STUB", "1");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("DATABASE_URL", "");
  vi.stubEnv("ADMIN_GITHUB_ID", "1001");
  vi.stubEnv("SITE_URL", "https://yotamfromm.dev");
});
afterEach(() => vi.unstubAllEnvs());

type Mail = { to: string[]; subject: string; text: string; html?: string; headers?: Record<string, string> };
const outbox = () => (g.__mailOutbox ?? []) as Mail[];
const mailsTo = (addr: string) => outbox().filter((m) => m.to.includes(addr));
const runAfter = async () => {
  const tasks = afterTasks.splice(0);
  await Promise.all(tasks.map((t) => t()));
};

async function api() {
  return import("../../src/app/api/comments/route");
}

async function send(fields: Record<string, unknown>) {
  const { POST } = await api();
  const res = await POST(
    new Request("http://localhost/api/comments/", {
      method: "POST",
      headers: { host: "localhost", origin: "http://localhost", "content-type": "application/json", "x-forwarded-for": `203.0.113.${++ipN}` },
      body: JSON.stringify({ mode: MODE, slug: SLUG, name: "דנה", body: "שלום", ...fields }),
    }),
  );
  const body = (await res.json()) as { comment?: Record<string, unknown>; error?: string };
  return { status: res.status, ...body };
}

async function list() {
  const { GET } = await api();
  const res = await GET(new Request(`http://localhost/api/comments/?mode=${MODE}&slug=${SLUG}`));
  return ((await res.json()) as { comments: Record<string, any>[] }).comments;
}

describe("depth-4 flattening", () => {
  it("a reply to a depth-4 comment is stored with that comment's parent and reply_to_id set", async () => {
    const c1 = await send({ body: "1" });
    const c2 = await send({ body: "2", replyTo: c1.comment!.id });
    const c3 = await send({ body: "3", replyTo: c2.comment!.id });
    const c4 = await send({ body: "4", replyTo: c3.comment!.id });
    const c5 = await send({ body: "5", replyTo: c4.comment!.id });
    expect(c2.comment).toMatchObject({ parentId: c1.comment!.id, replyToId: c1.comment!.id });
    expect(c4.comment).toMatchObject({ parentId: c3.comment!.id, replyToId: c3.comment!.id });
    // c4 is on level 4: answering it keeps the reply on level 4 (same parent as c4) and records whom it answers.
    expect(c5.status).toBe(201);
    expect(c5.comment).toMatchObject({ parentId: c3.comment!.id, replyToId: c4.comment!.id });
  });

  it("refuses a reply to a comment on another item or one that does not exist", async () => {
    const { getCommentStore } = await import("../../src/lib/comments/store");
    const store = (await getCommentStore())!;
    const other = await store.add({ mode: "together", postSlug: "other", authorName: "x", authorId: "a", body: "b", ipHash: "h" });
    expect((await send({ replyTo: other.id })).status).toBe(404);
    expect((await send({ replyTo: 99999 })).status).toBe(404);
  });
});

describe("removed comments", () => {
  it("keep their place with the name and body blanked while a visible reply hangs under them", async () => {
    const parent = await send({ name: "סודי", body: "טקסט שיוסר" });
    await send({ body: "תשובה", replyTo: parent.comment!.id });
    const { getCommentStore } = await import("../../src/lib/comments/store");
    await (await getCommentStore())!.remove(Number(parent.comment!.id), "spam");
    const comments = await list();
    const placeholder = comments.find((c) => c.id === parent.comment!.id)!;
    expect(placeholder).toMatchObject({ removed: true, authorName: null, body: null });
    expect(JSON.stringify(comments)).not.toContain("סודי");
    expect(JSON.stringify(comments)).not.toContain("טקסט שיוסר");
    expect(comments.find((c) => c.body === "תשובה")).toMatchObject({ parentId: parent.comment!.id, removed: false });
  });

  it("are omitted when no visible reply hangs under them, and take no new replies", async () => {
    const lonely = await send({ body: "יחידה" });
    const { getCommentStore } = await import("../../src/lib/comments/store");
    const store = (await getCommentStore())!;
    await store.remove(Number(lonely.comment!.id), "spam");
    expect((await list()).map((c) => c.id)).not.toContain(lonely.comment!.id);
    expect((await send({ replyTo: lonely.comment!.id })).status).toBe(409);
  });
});

describe("author badge", () => {
  it("is set at insert from the admin session only", async () => {
    session.current = { user: { uid: "stub:1001", githubId: "1001", name: "Yotam" } };
    const mine = await send({ name: "" });
    expect(mine.comment).toMatchObject({ isAuthor: true, authorName: "Yotam" });
    session.current = { user: { uid: "stub:2002", githubId: "2002", name: "Someone" } };
    expect((await send({})).comment).toMatchObject({ isAuthor: false });
    session.current = null;
    expect((await send({})).comment).toMatchObject({ isAuthor: false });
  });
});

describe("reply mail", () => {
  const OWNER_OPTED = { name: "דנה", email: "dana@example.com", notifyReplies: true };

  async function confirmFromMail(addr: string) {
    const mail = mailsTo(addr).find((m) => m.text.includes("/api/comments/confirm/"))!;
    const url = /https?:\/\/\S+\/api\/comments\/confirm\/\?token=[^\s]+/.exec(mail.text)![0];
    const token = new URL(url).searchParams.get("token")!;
    const route = await import("../../src/app/api/comments/confirm/route");
    return { url, token, route };
  }

  async function confirmAll(addr: string) {
    const route = await import("../../src/app/api/comments/confirm/route");
    for (const m of mailsTo(addr).filter((x) => x.text.includes("/api/comments/confirm/"))) {
      const token = new URL(/https?:\/\/\S+\/api\/comments\/confirm\/\?token=[^\s]+/.exec(m.text)![0]).searchParams.get("token")!;
      await route.POST(new Request(`http://localhost/api/comments/confirm/?token=${token}`, { method: "POST" }));
    }
  }

  it("sends no reply mail to a comment that was never confirmed", async () => {
    const first = await send({ ...OWNER_OPTED, body: "ראשונה" });
    await runAfter();
    await send({ name: "אורי", body: "תשובה", replyTo: first.comment!.id });
    await runAfter();
    expect(mailsTo("dana@example.com").filter((m) => m.text.includes("תשובה"))).toHaveLength(0);
    expect(mailsTo("dana@example.com")).toHaveLength(1); // only the confirm mail
  });

  it("confirm: GET changes nothing, POST confirms; then replies mail with stop links", async () => {
    const first = await send({ ...OWNER_OPTED, body: "ראשונה" });
    await runAfter();
    const { token, route } = await confirmFromMail("dana@example.com");
    const { getCommentStore } = await import("../../src/lib/comments/store");
    const store = (await getCommentStore())!;
    const id = Number(first.comment!.id);

    const page = await route.GET(new Request(`http://localhost/api/comments/confirm/?token=${token}`));
    expect(await page.text()).toContain("<form");
    expect((await store.notifyTarget(id))!.notifyReplies).toBe(false);
    expect((await route.POST(new Request(`http://localhost/api/comments/confirm/?token=${token}`, { method: "POST" }))).status).toBe(200);
    expect((await store.notifyTarget(id))!.notifyReplies).toBe(true);

    await send({ name: "אורי", body: "מגיבים לך", replyTo: first.comment!.id });
    await runAfter();
    const reply = mailsTo("dana@example.com").find((m) => m.text.includes("מגיבים לך"))!;
    expect(reply.subject).toBe("[yotamfromm.dev] תשובה חדשה לתגובה: המחיר האמיתי");
    expect(reply.text).toMatch(/api\/comments\/stop\/\?token=one\./);
    expect(reply.text).toMatch(/api\/comments\/stop\/\?token=all\./);
    expect(reply.headers?.["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
    // The owner is told about every comment and reply.
    const { ownerEmail } = await import("../../src/lib/email");
    expect(mailsTo(ownerEmail()).map((m) => m.subject)).toEqual([
      "[yotamfromm.dev] תגובה חדשה: המחיר האמיתי",
      "[yotamfromm.dev] תשובה חדשה: המחיר האמיתי",
    ]);
  });

  it("(a) a confirmed address from comment A does not enable mail for a new opted-in comment B until B's own token is confirmed", async () => {
    const a = await send({ ...OWNER_OPTED, body: "ראשונה" });
    await runAfter();
    await confirmAll("dana@example.com");
    const before = mailsTo("dana@example.com").length;
    const b = await send({ ...OWNER_OPTED, body: "שנייה" });
    await runAfter();
    // B gets its own confirm mail (no address-level shortcut).
    expect(mailsTo("dana@example.com")).toHaveLength(before + 1);
    const { getCommentStore } = await import("../../src/lib/comments/store");
    const store = (await getCommentStore())!;
    expect((await store.notifyTarget(Number(b.comment!.id)))!.notifyReplies).toBe(false);
    await send({ name: "אורי", body: "תשובה ל-B", replyTo: b.comment!.id });
    await runAfter();
    expect(mailsTo("dana@example.com").filter((m) => m.text.includes("תשובה ל-B"))).toHaveLength(0);
    // A's token cannot confirm B, and B's own token does.
    await confirmAll("dana@example.com");
    expect((await store.notifyTarget(Number(b.comment!.id)))!.notifyReplies).toBe(true);
    await send({ name: "אורי", body: "תשובה שנייה ל-B", replyTo: b.comment!.id });
    await runAfter();
    expect(mailsTo("dana@example.com").filter((m) => m.text.includes("תשובה שנייה ל-B"))).toHaveLength(1);
    expect(a.comment!.id).not.toBe(b.comment!.id);
  });

  it("(c) a replier typing the target's email still triggers the notification to the confirmed target", async () => {
    const first = await send({ ...OWNER_OPTED, body: "ראשונה" });
    await runAfter();
    await confirmAll("dana@example.com");
    await send({ name: "מתחזה", email: "Dana@Example.com", body: "עונה עם המייל של דנה", replyTo: first.comment!.id });
    await runAfter();
    expect(mailsTo("dana@example.com").filter((m) => m.text.includes("עונה עם המייל של דנה"))).toHaveLength(1);
  });

  it("never mails a reader about their own reply (same author id)", async () => {
    session.current = { user: { uid: "stub:1001", githubId: "1001", name: "Dana" } }; // admin: author id = session uid
    const first = await send({ ...OWNER_OPTED, body: "ראשונה" });
    await runAfter();
    await confirmAll("dana@example.com");
    const before = mailsTo("dana@example.com").length;
    await send({ name: "דנה", body: "אני עונה לעצמי", replyTo: first.comment!.id });
    await runAfter();
    expect(mailsTo("dana@example.com").length).toBe(before);
  });

  it("stop for this comment and stop all: GET changes nothing, POST stops", async () => {
    const first = await send({ ...OWNER_OPTED, body: "ראשונה" });
    await runAfter();
    const { token, route } = await confirmFromMail("dana@example.com");
    await route.POST(new Request(`http://localhost/api/comments/confirm/?token=${token}`, { method: "POST" }));
    const { getCommentStore } = await import("../../src/lib/comments/store");
    const store = (await getCommentStore())!;
    const stop = await import("../../src/app/api/comments/stop/route");
    const { stopToken } = await import("../../src/lib/comments/tokens");

    const one = stopToken(SECRET, "one", Number(first.comment!.id));
    await stop.GET(new Request(`http://localhost/api/comments/stop/?token=${one}`));
    expect((await store.notifyTarget(Number(first.comment!.id)))!.notifyReplies).toBe(true);
    await stop.POST(new Request(`http://localhost/api/comments/stop/?token=${one}`, { method: "POST" }));
    expect((await store.notifyTarget(Number(first.comment!.id)))!.notifyReplies).toBe(false);

    const second = await send({ ...OWNER_OPTED, body: "שנייה" });
    const all = stopToken(SECRET, "all", Number(second.comment!.id));
    await stop.POST(new Request(`http://localhost/api/comments/stop/?token=${all}`, { method: "POST" }));
    expect((await store.notifyTarget(Number(second.comment!.id)))!.notifyReplies).toBe(false);
    expect((await store.notifyTarget(Number(first.comment!.id)))!.notifyReplies).toBe(false);
    // A forged token does nothing.
    expect((await stop.POST(new Request(`http://localhost/api/comments/stop/?token=all.${second.comment!.id}.${"A".repeat(43)}`, { method: "POST" }))).status).toBe(400);
  });

  it("(b) replaying a confirm token after stop-all (or stop-one) does not re-enable", async () => {
    const first = await send({ ...OWNER_OPTED, body: "ראשונה" });
    await runAfter();
    const { token, route } = await confirmFromMail("dana@example.com");
    const { getCommentStore } = await import("../../src/lib/comments/store");
    const store = (await getCommentStore())!;
    const stop = await import("../../src/app/api/comments/stop/route");
    const { stopToken } = await import("../../src/lib/comments/tokens");
    const id = Number(first.comment!.id);
    const post = () => route.POST(new Request(`http://localhost/api/comments/confirm/?token=${token}`, { method: "POST" }));
    expect((await post()).status).toBe(200);
    await stop.POST(new Request(`http://localhost/api/comments/stop/?token=${stopToken(SECRET, "all", id)}`, { method: "POST" }));
    expect((await post()).status).toBe(400);
    expect((await store.notifyTarget(id))!.notifyReplies).toBe(false);
    // Same for stop-one on a second comment.
    const second = await send({ ...OWNER_OPTED, body: "שנייה" });
    await runAfter();
    const mails = mailsTo("dana@example.com").filter((m) => m.text.includes("/api/comments/confirm/"));
    const t2 = new URL(/https?:\/\/\S+\/api\/comments\/confirm\/\?token=[^\s]+/.exec(mails[mails.length - 1].text)![0]).searchParams.get("token")!;
    await stop.POST(new Request(`http://localhost/api/comments/stop/?token=${stopToken(SECRET, "one", Number(second.comment!.id))}`, { method: "POST" }));
    expect((await route.POST(new Request(`http://localhost/api/comments/confirm/?token=${t2}`, { method: "POST" }))).status).toBe(400);
    expect((await store.notifyTarget(Number(second.comment!.id)))!.notifyReplies).toBe(false);
  });

  it("(d) sends at most 3 confirm mails per address per day, even under concurrency", async () => {
    await Promise.all(Array.from({ length: 3 }, (_, i) => send({ ...OWNER_OPTED, body: `c${i}` })));
    // Two more IPs' worth of posts (the IP limit is per IP, each send uses its own).
    await Promise.all(Array.from({ length: 3 }, (_, i) => send({ ...OWNER_OPTED, body: `d${i}` })));
    await runAfter();
    expect(mailsTo("dana@example.com").filter((m) => m.text.includes("/api/comments/confirm/"))).toHaveLength(3);
  });

  it("a confirm token expires after 7 days and cannot be used as a stop token", async () => {
    const { confirmToken, verifyConfirmToken, verifyStopToken, stopToken } = await import("../../src/lib/comments/tokens");
    const now = Date.now();
    const t = confirmToken(SECRET, 5, now, "n1");
    expect(verifyConfirmToken(SECRET, t, now + 6 * 86_400_000, "n1")).toBe(5);
    expect(verifyConfirmToken(SECRET, t, now + 6 * 86_400_000, "n2")).toBeNull();
    expect(verifyConfirmToken(SECRET, t, now + 8 * 86_400_000, "n1")).toBeNull();
    expect(verifyConfirmToken("other", t, now, "n1")).toBeNull();
    expect(verifyStopToken(SECRET, t)).toBeNull();
    expect(verifyConfirmToken(SECRET, stopToken(SECRET, "one", 5), now, "n1")).toBeNull();
  });
});

describe("thread rules (pure)", () => {
  it("readerThread keeps a removed ancestor of a visible reply and drops a removed leaf", async () => {
    const { readerThread } = await import("../../src/lib/comments/thread");
    const mk = (id: number, parentId: number | null, status: "visible" | "removed") =>
      ({ id, parentId, status, mode: MODE, postSlug: SLUG, replyToId: parentId, authorName: "n", authorId: "a", body: "b", isAuthor: false, removedReason: null, removedBy: null, removedAt: null, createdAt: "2026-01-01T00:00:00Z" }) as never;
    const out = readerThread([mk(1, null, "removed"), mk(2, 1, "visible"), mk(3, null, "removed")]);
    expect(out.map((c: { id: number }) => c.id)).toEqual([1, 2]);
  });
});
