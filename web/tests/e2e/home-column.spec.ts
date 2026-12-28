import { expect, test, type Page } from "@playwright/test";

// Home column (2026-10-27; the story 2026-10-28): from desktop width up, the story's columns, the recent section and the
// newsletter sit in a centred 80% column; the story's grounds stay edge to edge. Phones keep the gutter.

async function open(page: Page) {
  const res = await page.goto("/");
  expect(res?.status()).toBe(200);
  await expect(page.locator("#home-story > article.home-chapter")).toHaveCount(3);
}

/** Bring the story's first chapter to the top of the screen. */
async function toStory(page: Page) {
  await page.evaluate(() => document.querySelector(".home-chapter")!.scrollIntoView({ behavior: "instant" }));
}

test.use({ contextOptions: { reducedMotion: "reduce" } });

test.describe("home column", () => {
  test("desktop: the story's columns, recent and newsletter content are a centred 80% column; the grounds are full width", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page);
    await toStory(page);
    const w = await page.evaluate(() => innerWidth);
    // the story (from 80rem): the composition is centred, so the left margin (where the dots sit, centred in it) is as wide
    // as the space right of the character's column
    const rail = (await page.locator(".home-story-rail").boundingBox())!;
    const dots = (await page.locator(".home-story-dots-wrap").boundingBox())!;
    const margin = w - (rail.x + rail.width);
    expect(margin, "a margin on each side").toBeGreaterThan(0);
    expect(Math.abs(dots.x + dots.width / 2 - margin / 2), "the dots centred in a margin as wide as the right one").toBeLessThanOrEqual(2);
    const loc = page.locator(".home-recent-modes").first();
    await loc.scrollIntoViewIfNeeded();
    const b = (await loc.boundingBox())!;
    expect(Math.abs(b.width - 0.8 * w), "recent width").toBeLessThanOrEqual(2);
    expect(Math.abs(b.x - 0.1 * w), "recent x").toBeLessThanOrEqual(2);
    await toStory(page);
    for (const g of await page.locator(".home-chapter-ground").all()) {
      const gb = (await g.boundingBox())!;
      expect(Math.abs(gb.width - w)).toBeLessThanOrEqual(1);
    }
  });

  test("64-80rem: the story's character and dots sit on the 10% lines", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 800 });
    await open(page);
    await toStory(page);
    const w = await page.evaluate(() => innerWidth);
    const rail = (await page.locator(".home-story-rail").boundingBox())!;
    expect(Math.abs(rail.x + rail.width - 0.9 * w), "rail edge").toBeLessThanOrEqual(2);
    const dots = (await page.locator(".home-story-dots-wrap").boundingBox())!;
    expect(Math.abs(dots.x - 0.1 * w), "dots edge").toBeLessThanOrEqual(2);
  });

  test("after a client-side navigation from / to /about/, the header keeps the page gutter (the 80% column is the home's only)", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page);
    await page.locator('.site-footer a[href="/about/"]').first().click();
    await expect(page).toHaveURL(/\/about\/$/);
    const x = (await page.locator(".site-header").boundingBox())!.x;
    expect(x, "header starts at the ~2.5% gutter, not 10%").toBeLessThanOrEqual(1440 * 0.035);
  });

  test("phone: the story keeps the page gutter", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await open(page);
    await toStory(page);
    const w = await page.evaluate(() => innerWidth);
    for (const sel of [".home-story-rail", ".home-chapter-body"]) {
      const b = (await page.locator(sel).first().boundingBox())!;
      expect(b.width, sel).toBeGreaterThanOrEqual(w - 2 * 48);
      expect(b.x, sel).toBeGreaterThan(0);
    }
  });
});

// the 80% column must not squeeze the story's text: on common laptop and desktop sizes every chapter's text stays inside
// its column and the screen, nothing in the story is clipped, and the character and the text never overlap
for (const [width, height] of [[1024, 768], [1280, 800], [1366, 768], [1440, 800], [1536, 864], [1680, 1050], [1920, 1080], [2560, 1440]] as const) {
  test(`${width}x${height}: nothing in the story overflows in the 80% column`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page);
    await toStory(page);
    const r = await page.evaluate(() => {
      const out: string[] = [];
      const rail = document.querySelector(".home-story-poses")!.getBoundingClientRect();
      for (const body of document.querySelectorAll<HTMLElement>(".home-chapter-body")) {
        const b = body.getBoundingClientRect();
        if (b.left < 0 || b.right > innerWidth) out.push(`body outside the screen: ${b.left}-${b.right}`);
        if (b.left < rail.right && b.right > rail.left) out.push("body overlaps the character's column");
        for (const e of body.querySelectorAll<HTMLElement>("h2, p, a")) {
          const x = e.getBoundingClientRect();
          if (x.left < b.left - 1 || x.right > b.right + 1) out.push(`${e.className} leaves its column`);
          if (e.scrollWidth > e.clientWidth + 1) out.push(`${e.className} is cut`);
        }
      }
      // nothing in the story clips its content
      for (const e of document.querySelectorAll<HTMLElement>("#home-story *")) {
        const s = getComputedStyle(e);
        // a fan card's title is clamped to two lines on purpose (its link still carries the whole title)
        const clips = (s.overflowX !== "visible" || s.overflowY !== "visible") && !e.classList.contains("home-fan-title");
        if (clips && e.offsetParent !== null && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1)) out.push(`${e.className} clips`);
      }
      return out;
    });
    expect(r).toEqual([]);
  });
}
