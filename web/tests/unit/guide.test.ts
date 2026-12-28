// r6 G21: the guide component. 1. guideState: per-visitor close memory, every storage access wrapped;
// 2. the markup of ModeFigure and of a shown hint (role="note", a named close button, decorative face, links);
// 3. on the server a hint renders nothing inside its slot, so a closed hint never flashes after hydration.
// The keyboard close (Escape, the button) and the reduced-motion static pose are checked in the browser (Verify).
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GuideHint, HintNote, ModeFigure } from "../../src/components/guide/Guide";
import { CHARACTER } from "../../src/components/guide/character-manifest";
import { GUIDE_COPY } from "../../src/components/guide/copy";
import { closeHint, hintKey, HINT_KEY_PREFIX, isHintClosed } from "../../src/components/guide/guideState";

function memoryStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
}
const throwing = {
  getItem: () => {
    throw new Error("SecurityError");
  },
  setItem: () => {
    throw new Error("QuotaExceededError");
  },
};

describe("guideState", () => {
  it("a hint is open until closed, then stays closed for this visitor", () => {
    const s = memoryStorage();
    expect(isHintClosed("developer-home", s)).toBe(false);
    expect(closeHint("developer-home", s)).toBe(true);
    expect(isHintClosed("developer-home", s)).toBe(true);
    expect(s.m.get(`${HINT_KEY_PREFIX}developer-home`)).toBe("1");
    expect(isHintClosed("philosopher-home", s)).toBe(false);
  });
  it("storage that throws or is missing never breaks the page: the hint shows again, the close is not stored", () => {
    expect(isHintClosed("x", throwing)).toBe(false);
    expect(closeHint("x", throwing)).toBe(false);
    expect(isHintClosed("x", null)).toBe(false);
    expect(closeHint("x", null)).toBe(false);
  });
  it("ids are short slugs; anything else is refused", () => {
    expect(hintKey("article-end:philosopher")).toBe(`${HINT_KEY_PREFIX}article-end:philosopher`);
    for (const bad of ["", "Has Space", "../x", "a".repeat(81), "עברית"]) expect(() => hintKey(bad)).toThrow();
  });
});

describe("ModeFigure", () => {
  for (const mode of ["together", "developer", "philosopher"] as const) {
    it(`${mode}: the pose's image with its size and Hebrew alt, inside the mode's glow`, () => {
      const html = renderToStaticMarkup(createElement(ModeFigure, { mode }));
      const img = CHARACTER[mode];
      expect(img).not.toBeNull();
      expect(html).toContain(`data-mode="${mode}"`);
      expect(html).toContain('class="guide-figure-glow" aria-hidden="true"');
      expect(html).toContain(`src="${img!.src.replace(/&/g, "&amp;")}"`);
      expect(html).toContain(`width="${img!.width}"`);
      expect(html).toContain(`alt="${GUIDE_COPY.alt[mode]}"`);
      expect(html).toContain('loading="lazy"');
    });
  }
  it("a caller's alt wins and priority loads eagerly", () => {
    const html = renderToStaticMarkup(createElement(ModeFigure, { mode: "together", alt: "אל יחד", priority: true }));
    expect(html).toContain('alt="אל יחד"');
    expect(html).toContain('loading="eager"');
    expect(html).toMatch(/fetchPriority="high"|fetchpriority="high"/);
  });
  it("never shows a picture of Yotam: every pose is the guide character", () => {
    for (const mode of ["together", "developer", "philosopher"] as const) {
      const html = renderToStaticMarkup(createElement(ModeFigure, { mode }));
      expect(html).toContain("/media/character/");
      expect(html).not.toContain("/media/hero/me-");
    }
  });
});

describe("GuideHint", () => {
  it("on the server the slot is empty (the hint appears after hydration, only if not closed)", () => {
    const html = renderToStaticMarkup(createElement(GuideHint, { id: "developer-home", place: "mode-home", text: "שלום" }));
    expect(html).toMatch(/^<div class="guide-hint-slot" data-place="mode-home" tabindex="-1"><\/div>$/i);
  });
  it("a shown hint is a named note with the text, a decorative face, links and a named close button", () => {
    const html = renderToStaticMarkup(
      createElement(HintNote, {
        id: "article-end",
        pose: "hint-philosopher",
        text: "סיימת לקרוא.",
        links: [{ href: "/philosopher/blog/", label: "עוד לקרוא" }],
        labels: { noteLabel: GUIDE_COPY.noteLabel, close: GUIDE_COPY.close },
        onClose: () => {},
        onKeyDown: () => {},
      }),
    );
    expect(html).toContain(`role="note" aria-label="${GUIDE_COPY.noteLabel}"`);
    expect(html).toContain("סיימת לקרוא.");
    expect(html).toContain('<a href="/philosopher/blog/">עוד לקרוא</a>');
    expect(html).toMatch(/<img class="guide-hint-face" src="\/media\/character\/hint-philosopher\.webp\?v=[0-9a-f]+" alt=""/);
    expect(html).toContain(`<button type="button" class="guide-hint-close" aria-label="${GUIDE_COPY.close}">`);
    expect(html).toContain('aria-hidden="true" focusable="false"');
  });
});
