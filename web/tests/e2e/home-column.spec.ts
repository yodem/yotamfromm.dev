import { expect, test, type Page } from "@playwright/test";

// Home column (2026-10-27; the sections 2026-12-23): from desktop width up, each mode's content and the newsletter sit in a
// centred 80% column; the sections' grounds stay edge to edge. Phones keep the gutter.

async function open(page: Page) {
  expect((await page.goto("/"))?.status()).toBe(200);
  await expect(page.locator("#home-modes > article.home-mode")).toHaveCount(3);
}

test.use({ contextOptions: { reducedMotion: "reduce" } });

test.describe("home column", () => {
  test("desktop: every mode's content is a centred 80% column; the grounds are full width; the characters alternate sides", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page);
    const r = await page.evaluate(() =>
      [...document.querySelectorAll(".home-mode")].map((m) => {
        const boxes = [...m.querySelectorAll(".home-mode-figure, .home-mode-cards")].map((e) => e.getBoundingClientRect());
        return { w: innerWidth, left: Math.min(...boxes.map((b) => b.left)), right: Math.max(...boxes.map((b) => b.right)), ground: m.querySelector(".home-mode-ground")!.getBoundingClientRect().width, figureRight: boxes[0].left > boxes[1].left };
      }),
    );
    for (const m of r) {
      expect(Math.abs(m.left - 0.1 * m.w)).toBeLessThanOrEqual(2);
      expect(Math.abs(m.right - 0.9 * m.w)).toBeLessThanOrEqual(2);
      expect(Math.abs(m.ground - m.w)).toBeLessThanOrEqual(1);
    }
    expect(r.map((m) => m.figureRight)).toEqual([true, false, true]);
  });

  test("after a client-side navigation from / to /about/, the header keeps the page gutter (the 80% column is the home's only)", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page);
    await page.locator('.site-footer a[href="/about/"]').first().click();
    await expect(page).toHaveURL(/\/about\/$/);
    const x = (await page.locator(".site-header").boundingBox())!.x;
    expect(x, "header starts at the ~2.5% gutter, not 10%").toBeLessThanOrEqual(1440 * 0.035);
  });

  test("phone: the sections keep the page gutter", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await open(page);
    for (const sel of [".home-mode-figure", ".home-mode-cards"]) {
      const b = (await page.locator(sel).first().boundingBox())!;
      expect(b.width, sel).toBeGreaterThanOrEqual(375 - 2 * 48);
      expect(b.x, sel).toBeGreaterThan(0);
    }
  });
});

// on common sizes the character, the text and the cards never overlap, stay inside the screen, and nothing is cut
for (const [width, height] of [[768, 1024], [1024, 768], [1280, 800], [1366, 768], [1440, 800], [1536, 864], [1680, 1050], [1920, 1080], [2560, 1440]] as const) {
  test(`${width}x${height}: nothing in the sections overlaps, overflows or is cut`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page);
    const r = await page.evaluate(() => {
      const out: string[] = [];
      for (const m of document.querySelectorAll<HTMLElement>(".home-mode")) {
        const parts = [".home-mode-figure", ".home-mode-head", ".home-mode-cards"].map((s) => [s, m.querySelector(s)!.getBoundingClientRect()] as const);
        for (const [i, [a, x]] of parts.entries()) {
          if (x.left < 0 || x.right > innerWidth + 1) out.push(`${m.dataset.mode} ${a} outside the screen`);
          for (const [b, y] of parts.slice(i + 1)) if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 1) out.push(`${m.dataset.mode} ${a} overlaps ${b}`);
        }
        for (const e of m.querySelectorAll<HTMLElement>("h2, h3, p, .home-mode-link, .card, .card-body")) {
          // a tight line box is lower than its letters; that cuts nothing unless the element clips
          const clips = getComputedStyle(e).overflowY !== "visible";
          if (e.scrollWidth > e.clientWidth + 1 || (clips && e.scrollHeight > e.clientHeight + 1)) out.push(`${m.dataset.mode} ${e.className} is cut`);
        }
      }
      return out;
    });
    expect(r).toEqual([]);
  });
}
