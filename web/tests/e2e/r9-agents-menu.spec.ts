// r9b A3 (F295): the agents menu panel is always fully inside the viewport and above its toggle, on the home page and
// on a long post scrolled to the bottom, at phone, short-phone and desktop sizes. Published content only.
import { expect, test, type Page } from "@playwright/test";
import { getPublished } from "../../src/lib/items";
import { itemPath } from "../../src/lib/routes";

const published = getPublished().filter((i) => i.type === "post" || i.type === "article");
const longest = published[0];

const SIZES = [
  { name: "375x667", width: 375, height: 667, touch: true },
  { name: "390x844", width: 390, height: 844, touch: true },
  { name: "1280x800", width: 1280, height: 800, touch: false },
  { name: "1440x900", width: 1440, height: 900, touch: false },
  { name: "375x480", width: 375, height: 480, touch: true },
];

async function check(page: Page) {
  const toggle = page.locator(".guide-avatar-toggle");
  await expect(toggle).toBeVisible();
  await toggle.click();
  const panel = page.locator(".guide-avatar-panel");
  await expect(panel).toBeVisible();
  const m = await page.evaluate(() => {
    const p = document.querySelector(".guide-avatar-panel")!.getBoundingClientRect();
    const t = document.querySelector(".guide-avatar-toggle")!.getBoundingClientRect();
    const el = document.querySelector(".guide-avatar-panel") as HTMLElement;
    return {
      top: p.top, bottom: p.bottom, left: p.left, right: p.right, toggleTop: t.top,
      w: innerWidth, h: innerHeight, scrolls: el.scrollHeight > el.clientHeight,
    };
  });
  expect(m.top).toBeGreaterThanOrEqual(0);
  expect(m.bottom).toBeLessThanOrEqual(m.h);
  expect(m.left).toBeGreaterThanOrEqual(0);
  expect(m.right).toBeLessThanOrEqual(m.w);
  expect(m.bottom).toBeLessThanOrEqual(m.toggleTop);
  return m;
}

for (const s of SIZES) {
  test.describe(s.name, () => {
    test.use({ viewport: { width: s.width, height: s.height }, isMobile: s.touch, hasTouch: s.touch });

    test("home: the open panel is inside the viewport and above the toggle", async ({ page }) => {
      await page.goto("/");
      await check(page);
    });

    test("long post at the bottom: the open panel is inside the viewport", async ({ page }) => {
      test.skip(!longest, "no published post");
      await page.goto(itemPath(longest));
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await check(page);
    });

    test("Escape closes the panel and returns focus to the toggle", async ({ page }) => {
      await page.goto("/");
      await page.locator(".guide-avatar-toggle").click();
      await expect(page.locator(".guide-avatar-panel")).toBeVisible();
      await page.locator(".guide-avatar-panel .agent-row").first().focus();
      await page.keyboard.press("Escape");
      await expect(page.locator(".guide-avatar-panel")).toBeHidden();
      await expect(page.locator(".guide-avatar-toggle")).toBeFocused();
    });
  });
}

test.describe("short screen", () => {
  test.use({ viewport: { width: 375, height: 300 }, isMobile: true, hasTouch: true });
  test("the panel scrolls internally when it does not fit", async ({ page }) => {
    await page.goto("/");
    const m = await check(page);
    expect(m.h).toBe(300);
    expect(m.scrolls).toBe(true);
  });
});

// r9b review, r9c S2: with the home's sections on screen, a wheel over the open agents panel scrolls the panel (nothing on
// the page cancels a wheel, so the panel's own scroll just works).
test("a wheel over the open panel scrolls the panel", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 300 });
  await page.goto("/");
  await page.evaluate(() => document.querySelector("#home-modes")!.scrollIntoView());
  await page.locator(".guide-avatar-toggle").click();
  const panel = page.locator(".guide-avatar-panel");
  await expect(panel).toBeVisible();
  const before = await panel.evaluate((e) => ({ top: e.scrollTop, can: e.scrollHeight > e.clientHeight }));
  expect(before.can, "the panel overflows at 375x300").toBe(true);
  const box = (await panel.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 120);
  await expect.poll(() => panel.evaluate((e) => e.scrollTop)).toBeGreaterThan(before.top);
});
