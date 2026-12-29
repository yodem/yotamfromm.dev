import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { HOME_MODES } from "../../src/components/home/config";
import { EPIGRAPH, EPIGRAPH_REF } from "../../src/lib/site";
import { watchConsole } from "./helpers";

// Home (r8 H1-H3; 2026-12-23): the hero, one section per mode (home-modes.spec.ts holds their content, order, layout and
// no-JS checks), then the one newsletter. Runs once
// per viewport (the phone and desktop projects).

const MODES = HOME_MODES;

async function open(page: Page, theme?: "light" | "dark") {
  if (theme) await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
  const res = await page.goto("/");
  expect(res?.status()).toBe(200);
}

test("one h1 (r12: the headline); the verse exactly once, at the foot of the hero (r10)", async ({ page }) => {
  await open(page);
  const main = page.locator("main");
  await expect(main.locator("h1")).toHaveCount(1);
  await expect(main.locator("h1")).toHaveText("פילוסופיה, טכנולוגיה ומה שביניהם.");
  const quote = main.locator(".home-hero .hero-epigraph");
  await expect(quote).toHaveCount(1);
  await expect(quote.locator(".hero-epigraph-verse")).toHaveText(EPIGRAPH);
  await expect(quote.locator("figcaption")).toHaveText(EPIGRAPH_REF);
  const body = await page.locator("body").innerText();
  expect(body.split(EPIGRAPH).length - 1, "the verse appears once on the page").toBe(1);
  // r10: the verse left the stage and lies along the foot of the hero
  const q = (await quote.boundingBox())!;
  const hero = (await page.locator(".home-hero").boundingBox())!;
  expect(q.y + q.height, "the verse is in the bottom part of the hero").toBeGreaterThanOrEqual(hero.y + hero.height * 0.85);
});

test("G19: no AI image of Yotam on the home (no me-*.webp, no hero photo)", async ({ page }) => {
  await open(page);
  await expect(page.locator('main img[src*="/media/hero/me-"], main .home-hero-photo, main .home-hero-placeholder')).toHaveCount(0);
});

test("one section per mode in order, each with its link into the mode and its newest pieces", async ({ page }) => {
  await open(page);
  const modes = page.locator("#home-modes > article.home-mode");
  await expect(modes).toHaveCount(3);
  for (const [i, m] of MODES.entries()) {
    await expect(modes.nth(i)).toHaveAttribute("data-mode", m);
    await expect(modes.nth(i).locator(".home-mode-link")).toHaveAttribute("href", `/${m}/`);
    const cards = modes.nth(i).locator(`[data-recent="${m}"] .card-title a`);
    await expect(cards).toHaveCount(3);
    for (const href of await cards.evaluateAll((els) => els.map((e) => e.getAttribute("href") ?? ""))) expect(href).toMatch(new RegExp(`^/${m}/`));
  }
});

test("G5: no text is cut in the sections or their cards; no horizontal scroll", async ({ page }) => {
  await open(page);
  const cut = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>(".home-mode :is(h2, h3, p, a, time)")]
      .filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline")
      .map((e) => `${e.className}: ${e.scrollWidth} > ${e.clientWidth}`),
  );
  expect(cut).toEqual([]);
  const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  expect(sw).toBeLessThanOrEqual(iw);
});

test("one newsletter block, after the modes, called ניוזלטר", async ({ page }) => {
  await open(page);
  const main = page.locator("main");
  await expect(main.locator(".slot-subscribe")).toHaveCount(1);
  const modes = (await page.locator("#home-modes").boundingBox())!;
  const sub = (await main.locator(".slot-subscribe").boundingBox())!;
  expect(sub.y).toBeGreaterThanOrEqual(modes.y + modes.height - 1);
  await expect(main.locator(".slot-subscribe")).toContainText("ניוזלטר");
  // the block is never called "מכתב" (the word may appear in a piece's title)
  await expect(main.locator(".slot-subscribe")).not.toContainText("מכתב");
});

test("no samples or old daf parts on the home", async ({ page }) => {
  await open(page);
  const main = page.locator("main");
  for (const sel of [".home-daf", ".home-run", ".home-note", ".terminal", ".sample-tag", ".home-doors"]) await expect(main.locator(sel), sel).toHaveCount(0);
  await expect(main).not.toContainText("דוגמה");
});

for (const theme of ["light", "dark"] as const) {
  test(`axe: no serious or critical violations, ${theme}`, async ({ page }) => {
    const errors = watchConsole(page);
    await open(page, theme);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const r = await new AxeBuilder({ page }).analyze();
    const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
    expect(bad).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("reduced motion: nothing with text in main is faded or hidden", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await open(page);
  const faded = await page.evaluate(() =>
    [...document.querySelectorAll("main *")]
      .filter((el) => {
        const s = getComputedStyle(el);
        return (el.textContent ?? "").trim() && (s.visibility === "hidden" || Number(s.opacity) < 1) &&
          !el.closest("[hidden], .sr-only, .subscribe-outcome");
      })
      .map((el) => el.className),
  );
  expect(faded).toEqual([]);
  await ctx.close();
});
