import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mailSubject, renderMail, siteHost } from "../../src/lib/mail/layout";

beforeEach(() => vi.stubEnv("SITE_URL", "https://yotamfromm.dev"));
afterEach(() => vi.unstubAllEnvs());

describe("mail subjects use the [host] pattern", () => {
  it("is `[host] event: title`, host from the site config, on one line", () => {
    expect(siteHost()).toBe("yotamfromm.dev");
    expect(mailSubject("תגובה חדשה", "המחיר האמיתי")).toBe("[yotamfromm.dev] תגובה חדשה: המחיר האמיתי");
    expect(mailSubject("אישור הרשמה", "a\r\nb")).toBe("[yotamfromm.dev] אישור הרשמה: a b");
    vi.stubEnv("SITE_URL", "https://example.org");
    expect(mailSubject("x")).toBe("[example.org] x");
  });

  it("every sender builds its subject with it", async () => {
    const { newCommentEmail, draftReadyEmail } = await import("../../src/lib/notify");
    const { renderWelcomeMail } = await import("../../src/lib/newsletter/welcome-mail");
    const { renderDigest } = await import("../../src/lib/newsletter/digest");
    const { replyConfirmEmail } = await import("../../src/lib/comments/mails");
    const subjects = [
      newCommentEmail({ postSlug: "s", authorName: "a", body: "b", title: "כותרת" }).subject,
      newCommentEmail({ postSlug: "s", authorName: "a", body: "b", title: "כותרת", isReply: true }).subject,
      draftReadyEmail({ mode: "philosopher", slug: "s", title: "כותרת" }).subject,
      renderWelcomeMail({ baseUrl: "https://yotamfromm.dev", unsubscribeUrl: "https://yotamfromm.dev/u", items: [] }).subject,
      renderDigest([], { baseUrl: "https://yotamfromm.dev", unsubscribeUrl: "https://yotamfromm.dev/u" }).subject,
      replyConfirmEmail({ commentId: 1, title: "כותרת", secret: "s", nonce: "n", nowMs: 1 }).subject,
    ];
    for (const s of subjects) expect(s).toMatch(/^\[yotamfromm\.dev\] [^:]+(: .+)?$/);
    expect(subjects[0]).toBe("[yotamfromm.dev] תגובה חדשה: כותרת");
    expect(subjects[1]).toBe("[yotamfromm.dev] תשובה חדשה: כותרת");
  });
});

describe("renderMail", () => {
  it("is RTL for Hebrew and LTR for English, with a text twin from the same input", () => {
    const he = renderMail({ heading: "כותרת", lead: "פתיח", blocks: [{ type: "quote", text: "ציטוט" }], primary: { label: "פתיחה", url: "https://a.example/x" } });
    expect(he.html).toContain('<html dir="rtl" lang="he">');
    expect(he.text).toContain("כותרת");
    expect(he.text).toContain("> ציטוט");
    expect(he.text).toContain("פתיחה: https://a.example/x");
    const en = renderMail({ locale: "en", heading: "Title" });
    expect(en.html).toContain('<html dir="ltr" lang="en">');
    expect(en.text).toContain("Sent automatically from yotamfromm.dev.");
    expect(he.html).not.toMatch(/margin-left|margin-right|padding-left|padding-right|text-align:\s*(left|right)|#[0-9a-f]{3,6}\b/i);
  });

  it("escapes everything and keeps https links only (http only for the site's own origin)", () => {
    vi.stubEnv("SITE_URL", "http://localhost:3000");
    const r = renderMail({
      heading: "<script>x</script>",
      blocks: [{ type: "p", text: '"><img src=x onerror=1>' }, { type: "links", items: [{ label: "j", url: "javascript:alert(1)" }, { label: "d", url: "data:text/html,x" }, { label: "h", url: "http://evil.example/" }, { label: "ok", url: "http://localhost:3000/a" }] }],
      primary: { label: "p", url: "javascript:alert(1)" },
    });
    expect(r.html).not.toContain("<script>");
    expect(r.html).not.toContain("<img");
    expect(r.html + r.text).not.toMatch(/javascript:|data:text|evil\.example/);
    expect(r.html).toContain('href="http://localhost:3000/a"');
  });
});
