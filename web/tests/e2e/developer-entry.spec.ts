import { expect, test, type Page } from "@playwright/test";

// Stepping from the Hebrew side into the English developer side: skeleton bars for a moment, then the content rises
// in (entry-script.ts sets data-entry; motion.css does the rest). Not on a direct load; nothing under reduced motion.
// The skeleton is on screen for only ~350ms, so an in-page observer records whether it ever painted.
const WATCH = () => {
  const w = window as unknown as { __skel: boolean };
  w.__skel = false;
  const tick = () => {
    const el = document.querySelector("[data-entry-skeleton]");
    if (el) {
      const cs = getComputedStyle(el);
      if (cs.display !== "none" && cs.visibility !== "hidden" && Number(cs.opacity) > 0) w.__skel = true;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
const seen = (page: Page) => page.evaluate(() => (window as unknown as { __skel: boolean }).__skel);

test("from the home page into /developer/: skeleton shows, then the content", async ({ page }) => {
  await page.goto("/");
  await page.addInitScript(WATCH);
  await page.locator('a[href="/developer/"]').first().click();
  await page.waitForURL("**/developer/");
  await expect(page.locator("html")).toHaveAttribute("data-entry", "");
  await expect.poll(() => seen(page)).toBe(true);
  await expect(page.locator("[data-entry-skeleton]")).toBeHidden({ timeout: 1500 });
  await expect(page.locator("[data-entry-skeleton]")).toHaveAttribute("aria-hidden", "true");
  await expect(page.locator("h1").first()).toBeVisible();
  // the hand-off is one-time: the attribute is cleared, so in-app navigation inside the developer root never replays it
  await expect(page.locator("html")).not.toHaveAttribute("data-entry", "", { timeout: 2500 });
});

test("data-entry is cleared by the end of the rise, well inside the 3s fallback", async ({ page }) => {
  await page.goto("/");
  const t0 = Date.now();
  await page.locator('a[href="/developer/"]').first().click();
  await page.waitForURL("**/developer/");
  await expect(page.locator("html")).toHaveAttribute("data-entry", "");
  await expect(page.locator("html")).not.toHaveAttribute("data-entry", "", { timeout: 3500 });
  expect(Date.now() - t0).toBeLessThan(3500);
});

test("a direct load of /developer/ shows no skeleton", async ({ page }) => {
  await page.addInitScript(WATCH);
  await page.goto("/developer/");
  await expect(page.locator("h1").first()).toBeVisible();
  await page.waitForTimeout(600);
  await expect(page.locator("html")).not.toHaveAttribute("data-entry", "");
  expect(await seen(page)).toBe(false);
  await expect(page.locator("[data-entry-skeleton]")).toBeHidden();
});

test("a reload of /developer/ after arriving shows no skeleton", async ({ page }) => {
  await page.goto("/");
  await page.locator('a[href="/developer/"]').first().click();
  await page.waitForURL("**/developer/");
  await page.reload();
  await expect(page.locator("html")).not.toHaveAttribute("data-entry", "");
});

test.describe("reduced motion", () => {
  test("the cross-mode navigation shows no skeleton", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.addInitScript(WATCH);
    await page.locator('a[href="/developer/"]').first().click();
    await page.waitForURL("**/developer/");
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(page.locator("html")).not.toHaveAttribute("data-entry", "");
    expect(await seen(page)).toBe(false);
    await expect(page.locator("[data-entry-skeleton]")).toBeHidden();
  });
});
