import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ok = () => new Response(JSON.stringify({ id: "x" }), { status: 200 });
type Call = [string, RequestInit];

beforeEach(() => {
  vi.stubEnv("RESEND_API_KEY", "re_test_key_not_real");
  vi.stubEnv("OWNER_EMAIL", "owner@example.com");
  vi.stubEnv("NEWSLETTER_LIVE", "");
  vi.stubEnv("E2E_STUB", "");
  vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("test mode: real mail goes only to OWNER_EMAIL until NEWSLETTER_LIVE=1", () => {
  it("refuses a message with any non-owner recipient, without calling Resend", async () => {
    const fetchMock = vi.fn(async () => ok());
    vi.stubGlobal("fetch", fetchMock);
    const { createResendMailer } = await import("../../src/lib/email");
    const m = createResendMailer("re_test_key_not_real");
    expect(await m.send({ to: ["reader@example.com"], subject: "s", text: "t" })).toBe(false);
    expect(await m.send({ to: ["owner@example.com", "reader@example.com"], subject: "s", text: "t" })).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
    const logged = (console.info as unknown as { mock: { calls: unknown[][] } }).mock.calls.flat().join(" ");
    expect(logged).not.toContain("reader@example.com");
  });

  it("sends to the owner (case-insensitive)", async () => {
    const fetchMock = vi.fn(async () => ok());
    vi.stubGlobal("fetch", fetchMock);
    const { createResendMailer } = await import("../../src/lib/email");
    expect(await createResendMailer("k").send({ to: ["Owner@Example.com"], subject: "s", text: "t" })).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("falls back to the contact address when OWNER_EMAIL is unset", async () => {
    vi.stubEnv("OWNER_EMAIL", "");
    const { ownerEmail, joinEmail, emailParts } = await import("../../src/lib/email");
    expect(ownerEmail()).toBe(joinEmail(emailParts()));
  });

  it("live mode allows any recipient", async () => {
    vi.stubEnv("NEWSLETTER_LIVE", "1");
    const fetchMock = vi.fn(async () => ok());
    vi.stubGlobal("fetch", fetchMock);
    const { createResendMailer } = await import("../../src/lib/email");
    expect(await createResendMailer("k").send({ to: ["reader@example.com"], subject: "s", text: "t" })).toBe(true);
  });

  it("holds broadcasts outside live mode, and lets them through when live", async () => {
    const fetchMock = vi.fn(async () => ok());
    vi.stubGlobal("fetch", fetchMock);
    const { resendRequest } = await import("../../src/lib/email");
    expect(await resendRequest("k", "/broadcasts", { body: {} })).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    vi.stubEnv("NEWSLETTER_LIVE", "1");
    expect((await resendRequest("k", "/broadcasts", { body: {} }))?.ok).toBe(true);
  });

  it("uses MAIL_FROM as the sender", async () => {
    vi.stubEnv("MAIL_FROM", "Site <news@site.example>");
    const fetchMock = vi.fn(async () => ok());
    vi.stubGlobal("fetch", fetchMock);
    const { sendMail } = await import("../../src/lib/notify");
    await sendMail({ subject: "s", text: "t" });
    const body = JSON.parse(String((fetchMock.mock.calls[0] as unknown as Call)[1].body));
    expect(body).toMatchObject({ from: "Site <news@site.example>", to: ["owner@example.com"] });
  });
});

describe("draft-ready notification", () => {
  const draft = {
    mode: "philosopher" as const,
    slug: "on-time",
    title: 'על הזמן <script>alert(1)</script> & "עוד"',
    summary: "תקציר <b>מודגש</b>",
    previewUrl: "javascript:alert(1)",
    runId: 7,
    baseUrl: "https://site.example/",
  };

  it("is Hebrew RTL HTML with every value escaped and only safe links", async () => {
    const { draftReadyEmail } = await import("../../src/lib/notify");
    const { subject, html, text } = draftReadyEmail(draft);
    expect(html).toContain('<html dir="rtl" lang="he">');
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<b>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("javascript:");
    expect(html).toContain("https://site.example/admin/content/item/?mode=philosopher&amp;slug=on-time");
    expect(html).toContain("https://site.example/admin/runs/#run-7");
    expect(html).not.toMatch(/margin-left|margin-right|padding-left|padding-right|text-align:\s*(left|right)/);
    expect(subject).toContain("פילוסוף");
    expect(text).toContain("שום דבר לא מתפרסם בלי לחיצה שלך.");
    expect(text).toContain("https://site.example/admin/content/item/?mode=philosopher&slug=on-time");
    expect(html + text).not.toMatch(/\/publish|intent=publish/);
  });

  it("includes an http(s) preview link when given", async () => {
    const { draftReadyEmail } = await import("../../src/lib/notify");
    const { html } = draftReadyEmail({ ...draft, previewUrl: "http://192.0.2.10:4400/philosopher/on-time/" });
    expect(html).toContain('href="http://192.0.2.10:4400/philosopher/on-time/"');
  });

  it("notifyDraftReady mails the owner with both text and html", async () => {
    const fetchMock = vi.fn(async () => ok());
    vi.stubGlobal("fetch", fetchMock);
    const { notifyDraftReady } = await import("../../src/lib/notify");
    expect(await notifyDraftReady(draft)).toBe(true);
    const body = JSON.parse(String((fetchMock.mock.calls[0] as unknown as Call)[1].body));
    expect(body.to).toEqual(["owner@example.com"]);
    expect(body.html).toContain('dir="rtl"');
    expect(body.text).toContain("on-time");
  });
});
