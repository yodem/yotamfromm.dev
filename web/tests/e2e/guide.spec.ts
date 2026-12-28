// The guide's hint (r6 G21): role=note, closes with its button and with Escape, stays closed after a reload, is
// axe-clean in both themes, and its image does not bob under reduced motion. Written in round 6 verify; it runs once
// before the session closes (the round's test policy). Bare project (published content, no sign-in needed).
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const PAGE = "/contact/"; // homes and indexes show the character in their opener; the hints are on contact, about, the CV and an article's end
const note = (page: Page) => page.locator('[role="note"][data-guide-hint="contact"]');

test.describe("guide hint", () => {
  test("is a named note, closes with its button, and stays closed after a reload", async ({ page }) => {
    await page.goto(PAGE);
    await expect(note(page)).toBeVisible();
    await expect(note(page)).toHaveAttribute("aria-label", /.+/);
    await note(page).getByRole("button").click();
    await expect(note(page)).toHaveCount(0);
    await page.reload();
    await expect(page.locator(".guide-hint-slot")).toBeAttached();
    await expect(note(page)).toHaveCount(0);
  });

  test("closes with Escape", async ({ page }) => {
    await page.goto(PAGE);
    await expect(note(page)).toBeVisible();
    await note(page).getByRole("button").focus();
    await page.keyboard.press("Escape");
    await expect(note(page)).toHaveCount(0);
  });

  for (const theme of ["light", "dark"] as const) {
    test(`axe finds no serious issue with the hint open (${theme})`, async ({ page }) => {
      await page.addInitScript((t) => {
        try {
          localStorage.setItem("theme", t);
        } catch {
          /* storage can be blocked */
        }
      }, theme);
      await page.goto(PAGE);
      await expect(note(page)).toBeVisible();
      const results = await new AxeBuilder({ page }).analyze();
      const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id);
      expect(bad).toEqual([]);
    });
  }

  test("the hint image does not bob with reduced motion", async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto(PAGE);
    await expect(note(page)).toBeVisible();
    const name = await page.locator(".guide-hint-face").evaluate((el) => getComputedStyle(el).animationName);
    expect(name).toBe("none");
    await ctx.close();
  });

  test("the hint image bobs when motion is allowed", async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: "no-preference" });
    const page = await ctx.newPage();
    await page.goto(PAGE);
    await expect(note(page)).toBeVisible();
    const name = await page.locator(".guide-hint-face").evaluate((el) => getComputedStyle(el).animationName);
    expect(name).not.toBe("none");
    await ctx.close();
  });
});
