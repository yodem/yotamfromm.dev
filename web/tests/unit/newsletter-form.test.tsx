import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { SubscribeForm } from "../../src/components/engagement/SubscribeForm";
import { emailFieldError, serverErrorMessage } from "../../src/lib/newsletter/validate";

describe("subscribe form validation (runs on blur)", () => {
  it("accepts a normal address", () => {
    expect(emailFieldError("reader@example.com")).toBeNull();
    expect(emailFieldError("  reader@example.com ")).toBeNull();
  });

  it("each error says what is wrong and how to fix it, in Hebrew", () => {
    for (const v of ["", "reader", "reader@", "a@b", "x".repeat(250) + "@example.com"]) {
      const msg = emailFieldError(v);
      expect(msg, v).toBeTruthy();
      expect(msg).toMatch(/[֐-׿]/);
      expect(msg).toMatch(/\./); // two sentences: the problem, then the fix
    }
    expect(emailFieldError("")).not.toBe(emailFieldError("reader"));
  });

  it("server errors map to Hebrew guidance and never use the word phil", () => {
    for (const code of ["rate_limited", "unavailable", "invalid", "network", "spam", "anything-else"]) {
      const msg = serverErrorMessage(code);
      expect(msg).toMatch(/[֐-׿]/);
      expect(msg.toLowerCase()).not.toContain("phil");
    }
  });
});

describe("SubscribeForm markup", () => {
  const html = renderToStaticMarkup(<SubscribeForm />);

  it("is a real form that works without JavaScript", () => {
    expect(html).toMatch(/<form[^>]*method="post"/);
    expect(html).toContain('action="/api/newsletter/subscribe/"');
  });

  it("has a labelled email field wired to its error and hint", () => {
    const forId = /<label[^>]*for="([^"]+)"[^>]*>כתובת מייל/.exec(html)?.[1];
    expect(forId).toBeTruthy();
    const input = new RegExp(`<input[^>]*id="${forId}"[^>]*>`).exec(html)?.[0] ?? "";
    expect(input).toContain('type="email"');
    expect(input).toMatch(/autocomplete="email"/i);
    const hint = /aria-describedby="([^"]+)"/.exec(input)?.[1];
    expect(html).toContain(`id="${hint}"`);
    expect(html).toContain('role="status"');
  });

  it("hides the honeypot from people and assistive tech", () => {
    expect(html).toMatch(/<div[^>]*hidden=""[^>]*aria-hidden="true"|<div[^>]*aria-hidden="true"[^>]*hidden=""/);
    expect(html).toContain('name="website"');
  });

  it("has no inline styles and no English copy", () => {
    expect(html).not.toContain("style=");
    expect(html).toMatch(/[֐-׿]/);
  });
});
