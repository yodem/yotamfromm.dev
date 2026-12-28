import { expect, type Page } from "@playwright/test";

/** A body YouTube embed (lib/rehype-media.ts): YouTube's own player markup, which axe should not judge us on. */
export const YOUTUBE_EMBED = 'iframe[src^="https://www.youtube-nocookie.com/"]';

/**
 * The reading page fits the viewport: no body block (a long `pre` line, a table, an embed) past the screen edge, the
 * reading column no wider than the screen, and no side scroll. kant-songs-gadfly-chorus (2026-11-06) broke all three on
 * phones: its code block widened the column to 640px at 375px.
 */
export async function expectNoOverflow(page: Page) {
  const m = await page.evaluate(() => {
    const vw = document.documentElement.clientWidth;
    const body = document.querySelector(".read-body, .prose");
    const wide = [...document.querySelectorAll(".read-body > *, .prose > *, .media-frame")]
      .filter((e) => e.getBoundingClientRect().right > vw + 1 || e.getBoundingClientRect().left < -1)
      .map((e) => `${e.tagName.toLowerCase()}.${e.className} ${Math.round(e.getBoundingClientRect().width)}px`);
    return { vw, scrollWidth: document.documentElement.scrollWidth, body: body?.getBoundingClientRect().width ?? 0, wide };
  });
  expect(m.wide, `body blocks past the ${m.vw}px screen`).toEqual([]);
  expect(m.body, "reading column width").toBeLessThanOrEqual(m.vw);
  expect(m.scrollWidth, "page scrolls sideways").toBeLessThanOrEqual(m.vw);
}
