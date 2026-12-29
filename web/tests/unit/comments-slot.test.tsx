import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { CommentForm, CommentList, CommentsSlot } from "../../src/components/engagement/CommentsSlot";
import { commentErrorMessage } from "../../src/lib/comments/messages";

describe("CommentForm markup", () => {
  const html = renderToStaticMarkup(<CommentForm mode="philosopher" slug="two-are-better" onPosted={() => {}} />);

  it("has labelled name, email and comment fields, and says the email is never shown", () => {
    for (const label of ["שם לתצוגה", "מייל (לא חובה)", "תגובה"]) {
      const forId = new RegExp(`<label[^>]*for="([^"]+)"[^>]*>${label.replace(/[()]/g, "\\$&")}`).exec(html)?.[1];
      expect(forId, label).toBeTruthy();
      expect(html).toContain(`id="${forId}"`);
    }
    expect(html).toContain("לא יוצג");
    expect(html).toMatch(/<input[^>]*type="email"/);
    expect(html).toMatch(/<textarea[^>]*maxLength="2000"|<textarea[^>]*maxlength="2000"/);
  });

  it("hides the honeypot from people and assistive tech", () => {
    expect(html).toMatch(/<div[^>]*hidden=""[^>]*aria-hidden="true"|<div[^>]*aria-hidden="true"[^>]*hidden=""/);
    expect(html).toContain('name="website"');
  });

  it("has a live status region, no inline styles and Hebrew-only copy", () => {
    expect(html).toContain('role="status"');
    expect(html).not.toContain("style=");
    expect(html.toLowerCase()).not.toContain("phil");
    expect(html).toMatch(/[֐-׿]/);
  });

  it("never submits as a GET (no email in a URL when JavaScript is off)", () => {
    expect(html).toMatch(/<form[^>]*method="post"/);
  });

  it("in SSO-only mode without a session shows sign-in instead of the form", () => {
    const sso = renderToStaticMarkup(<CommentForm mode="philosopher" slug="x" ssoOnly signedIn={false} onPosted={() => {}} />);
    expect(sso).not.toContain("<form");
    expect(sso).toContain('href="/api/auth/signin/"');
    expect(sso).toMatch(/[֐-׿]/);
  });
});

describe("CommentList", () => {
  it("renders bodies as text with dir=auto, keeps niqqud, and links only http(s)", () => {
    const html = renderToStaticMarkup(
      <CommentList
        comments={[
          { id: 1, authorName: "יוֹסֵף", body: "בְּרֵאשִׁית ךםןףץ https://a.example <b>x</b> javascript:alert(1)", createdAt: "2026-10-22T10:00:00.000Z", mine: false },
        ]}
      />,
    );
    expect(html).toContain("יוֹסֵף");
    expect(html).toContain("בְּרֵאשִׁית ךםןףץ");
    expect(html).toContain('dir="auto"');
    expect(html).toContain('href="https://a.example/"');
    expect(html).toContain('rel="nofollow ugc noopener"');
    expect(html).not.toContain("<b>");
    expect(html).not.toContain('href="javascript');
    expect(html).toMatch(/<time[^>]*dateTime="2026-10-22T10:00:00.000Z"|<time[^>]*datetime="2026-10-22T10:00:00.000Z"/);
  });

  it("an empty list says so in Hebrew", () => {
    expect(renderToStaticMarkup(<CommentList comments={[]} />)).toMatch(/[֐-׿]/);
  });
});

describe("threads", () => {
  const at = "2026-10-22T10:00:00.000Z";
  const reply = { mode: "philosopher" as const, slug: "x", onPosted: () => {} };
  const comments = [
    { id: 1, parentId: null, replyToId: null, authorName: "דנה", body: "ראשונה", createdAt: at, mine: false, isAuthor: false },
    { id: 2, parentId: 1, replyToId: 1, authorName: "יותם פרום", body: "תשובה", createdAt: at, mine: false, isAuthor: true },
    { id: 3, parentId: 2, replyToId: 2, authorName: "אורי", body: "עמוק", createdAt: at, mine: false, isAuthor: false },
    { id: 4, parentId: 2, replyToId: 3, authorName: "מיכל", body: "מצוטטת", createdAt: at, mine: false, isAuthor: false },
    { id: 5, parentId: null, replyToId: null, authorName: null, body: null, createdAt: at, mine: false, isAuthor: false, removed: true },
    { id: 6, parentId: 5, replyToId: 5, authorName: "נועה", body: "תחת מוסרת", createdAt: at, mine: false, isAuthor: false },
  ];
  const html = renderToStaticMarkup(<CommentList comments={comments} reply={reply} />);

  it("nests replies, marks the author, and shows ↩ name when a flattened reply answers someone else", () => {
    expect(html).toMatch(/<ol class="comment-replies">/);
    expect(html).toContain("הכותב");
    expect(html).toContain("↩ אורי");
    expect(html).not.toContain("↩ דנה");
  });

  it("offers reply and collapse with gender-neutral Hebrew, and keeps a removed comment's place without name or body", () => {
    expect(html).toContain("להשיב");
    expect(html).toContain("לכווץ שרשור");
    expect(html).toContain("התגובה הוסרה");
    expect(html).toContain("תחת מוסרת");
    expect(html).not.toContain("null");
  });

  it("the reply button's accessible name starts with its visible text and names the comment's author", () => {
    expect(html).toMatch(/aria-label="להשיב לתגובה של דנה"><span aria-hidden="true">↩ <\/span>להשיב<\/button>/);
  });

  it("the reply form has the opt-in checkbox only once an email is typed (hidden at first render)", () => {
    const form = renderToStaticMarkup(<CommentForm mode="philosopher" slug="x" replyTo={1} onPosted={() => {}} onCancel={() => {}} />);
    expect(form).toContain("comment-reply-form");
    expect(form).not.toContain("שלחו לי מייל כשמישהו עונה לי");
  });
});

describe("CommentsSlot", () => {
  it("is a labelled section that waits for JavaScript before showing the form", () => {
    const html = renderToStaticMarkup(<CommentsSlot mode="together" slug="two-are-better" />);
    expect(html).toMatch(/<section[^>]*aria-labelledby="[^"]+"/);
    expect(html).toContain("<noscript>");
    expect(html).not.toContain("style=");
  });
});

describe("error messages", () => {
  it("every code maps to Hebrew that says what is wrong and how to fix it", () => {
    for (const code of [
      "empty", "too_long", "too_many_links", "name_required", "name_too_long", "invalid_email", "rate_limited",
      "unauthenticated", "csrf", "blocked", "not_found", "unavailable", "invalid", "network", "whatever",
    ]) {
      const msg = commentErrorMessage(code);
      expect(msg, code).toMatch(/[֐-׿]/);
      expect(msg, code).toMatch(/\..+\./);
      expect(msg.toLowerCase()).not.toContain("phil");
    }
  });
});
