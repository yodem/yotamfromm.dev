import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { HOME_MODES, RECENT_PER_MODE } from "../../src/components/home/config";
import { newestItems } from "../../src/components/home/sample";
import { getPublished } from "../../src/lib/items";
import { MODE_HOME } from "../../src/lib/modes";
import { itemPath } from "../../src/lib/routes";
import { watchConsole } from "./helpers";

// The home's sections (2026-12-23, replacing the scroll story and the recent bands): one per mode in the config's order,
// each with its character, its text, the way in and its three newest pieces as equal cards. Sets its own viewports.

type Home = { doors: Record<string, { title: string; short: string; enter: string }>; explain: Record<string, string> };
const HE = (JSON.parse(readFileSync(path.join(process.cwd(), "messages", "he.json"), "utf8")) as { home: Home }).home;
const SIZES = [{ width: 390, height: 844 }, { width: 1440, height: 900 }] as const;

async function open(page: Page, theme?: "light" | "dark") {
  if (theme) await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
  expect((await page.goto("/"))?.status()).toBe(200);
}

for (const size of SIZES) {
  test.describe(`home modes at ${size.width}`, () => {
    test.use({ viewport: size });

    test("each mode: heading, short line, description, link, then exactly its newest pieces; the page's sections in order", async ({ page }) => {
      await open(page);
      const modes = page.locator("#home-modes > article.home-mode");
      await expect(modes).toHaveCount(HOME_MODES.length);
      for (const [i, m] of HOME_MODES.entries()) {
        const s = modes.nth(i);
        await expect(s).toHaveAttribute("data-mode", m);
        await expect(s).toHaveAttribute("aria-labelledby", `home-mode-${m}-title`);
        await expect(s.locator("h2")).toHaveText(HE.doors[m].title);
        await expect(s.locator(".home-mode-short")).toHaveText(HE.doors[m].short);
        await expect(s.locator(".home-mode-lead")).toHaveText(HE.explain[m]);
        const link = s.locator(`a[data-mode-link="${m}"]`);
        await expect(link).toHaveCount(1);
        await expect(link).toHaveText(HE.doors[m].enter);
        await expect(link).toHaveAttribute("href", MODE_HOME[m]);
        const want = newestItems(m, getPublished({ mode: m }).filter((x) => !x.sample)).map((x) => itemPath(x));
        expect(want).toHaveLength(RECENT_PER_MODE);
        expect(await s.locator(".card-title a").evaluateAll((els) => els.map((e) => e.getAttribute("href")))).toEqual(want);
      }
      await expect(page.locator("main h1")).toHaveCount(1);
      expect(await page.locator(".home > section").evaluateAll((s) => s.map((e) => (e as HTMLElement).dataset.homeSection))).toEqual(["hero", "modes", "newsletter"]);
    });

    test("the three cards of a mode are equal in size, and every picture of the section loads", async ({ page }) => {
      await open(page);
      for (const m of HOME_MODES) {
        const s = page.locator(`#home-mode-${m}`);
        await s.scrollIntoViewIfNeeded();
        const boxes = await s.locator(".card").evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ w: r.width, h: r.height })));
        for (const b of boxes) {
          expect(Math.abs(b.w - boxes[0].w), m).toBeLessThanOrEqual(2);
          if (size.width >= 768) expect(Math.abs(b.h - boxes[0].h), m).toBeLessThanOrEqual(2);
        }
        for (const img of await s.locator("img").all()) {
          await img.scrollIntoViewIfNeeded();
          await expect.poll(() => img.evaluate((e) => (e as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
        }
      }
    });

    for (const theme of ["light", "dark"] as const) {
      test(`axe ${theme}: no serious or critical violation in the sections`, async ({ page }) => {
        const errors = watchConsole(page);
        await open(page, theme);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        const r = await new AxeBuilder({ page }).include("#home-modes").analyze();
        expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
        expect(errors).toEqual([]);
      });
    }
  });
}

test("each section fits about one laptop screen (1440x900)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  for (const m of HOME_MODES) expect((await page.locator(`#home-mode-${m}`).boundingBox())!.height, m).toBeLessThanOrEqual(900);
});

test("nothing pins or holds the page, and nothing in the sections animates with reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const r = await page.evaluate(() => {
    const root = document.getElementById("home-modes")!;
    return { sticky: [root, ...root.querySelectorAll("*")].filter((e) => getComputedStyle(e).position === "sticky").length, animations: root.getAnimations({ subtree: true }).length };
  });
  expect(r).toEqual({ sticky: 0, animations: 0 });
  await page.mouse.move(700, 450);
  await page.mouse.wheel(0, 400);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);
});

test("without JavaScript every section's text and cards are visible", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await open(page);
  const els = page.locator("#home-modes :is(h2, h3, .home-mode-lead, .home-mode-link)");
  expect(await els.count()).toBe(HOME_MODES.length * (3 + RECENT_PER_MODE));
  for (const el of await els.all()) await expect(el).toBeVisible();
  await ctx.close();
});

test("keyboard: Tab reaches each mode's link, then its cards, each with a visible ring", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  // Start from the last thing a visitor can focus before the section. Nothing is added to the page: React removes a
  // foreign element when it hydrates after the test put it there, and the focus went back to the top.
  const started = await page.evaluate(() => {
    const modes = document.getElementById("home-modes")!;
    const before = [...document.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([disabled])")].filter(
      (e) => e.tabIndex >= 0 && e.checkVisibility({ visibilityProperty: true }) && !e.closest("[inert]") && !!(e.compareDocumentPosition(modes) & Node.DOCUMENT_POSITION_FOLLOWING) && !modes.contains(e),
    );
    before.at(-1)?.focus();
    return document.activeElement === before.at(-1);
  });
  expect(started).toBe(true);
  const ring = () => page.locator(":focus").evaluate((e) => [e, e.closest(".card")].some((x) => x && getComputedStyle(x).outlineStyle !== "none"));
  for (const m of HOME_MODES) {
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toHaveAttribute("data-mode-link", m);
    expect(await ring()).toBe(true);
    for (let i = 0; i < RECENT_PER_MODE; i++) {
      await page.keyboard.press("Tab");
      await expect(page.locator(":focus")).toHaveAttribute("href", new RegExp(`^/${m}/`));
      expect(await ring()).toBe(true);
    }
  }
});
