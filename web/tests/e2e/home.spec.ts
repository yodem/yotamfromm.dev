import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { HOME_MODES } from "../../src/components/home/config";
import { EPIGRAPH, EPIGRAPH_REF } from "../../src/lib/site";
import { watchConsole } from "./helpers";

// Home (r8 H1-H3; the story 2026-10-28): the hero, the three modes as chapters (home-story.spec.ts holds the
// chapters' order, pose, motion, no-JS and per-chapter axe checks), recent per mode, then the one newsletter. Runs once
// per viewport (the phone and desktop projects).

const MODES = HOME_MODES;
const FIRST = MODES[0];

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

test("the story: one chapter per mode in order, each with its link into the mode; the first mode's recent cards link into it", async ({ page }) => {
  await open(page);
  const chapters = page.locator("#home-story > article.home-chapter");
  await expect(chapters).toHaveCount(3);
  for (const [i, m] of MODES.entries()) {
    await expect(chapters.nth(i)).toHaveAttribute("data-chapter", m);
    await expect(chapters.nth(i).locator(".home-chapter-link")).toHaveAttribute("href", `/${m}/`);
  }
  await expect(page.locator("#home-story")).toHaveAttribute("data-active", FIRST);
  const cards = page.locator(`.home-recent-mode[data-recent="${FIRST}"] .home-recent-link`);
  expect(await cards.count()).toBeGreaterThan(0);
  expect(await cards.count()).toBeLessThanOrEqual(3);
  for (const href of await cards.evaluateAll((els) => els.map((e) => e.getAttribute("href") ?? ""))) expect(href).toMatch(new RegExp(`^/${FIRST}/`));
});

test("G5: no text is cut in the chapters or the recent cards; no horizontal scroll", async ({ page }) => {
  await open(page);
  const cut = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>(".home-chapter-body :is(h2, p, a), .home-recent-link, .home-recent-title-line")]
      .filter((e) => e.scrollWidth > e.clientWidth + 1)
      .map((e) => `${e.className}: ${e.scrollWidth} > ${e.clientWidth}`),
  );
  expect(cut).toEqual([]);
  const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  expect(sw).toBeLessThanOrEqual(iw);
});

test("one newsletter block, after the story, called ניוזלטר", async ({ page }) => {
  await open(page);
  const main = page.locator("main");
  await expect(main.locator(".slot-subscribe")).toHaveCount(1);
  const story = (await page.locator("#home-story").boundingBox())!;
  const sub = (await main.locator(".slot-subscribe").boundingBox())!;
  expect(sub.y).toBeGreaterThanOrEqual(story.y + story.height - 1);
  await expect(main.locator(".slot-subscribe")).toContainText("ניוזלטר");
  // the block is never called "מכתב" (the word may appear in a piece's title, in the story's fan or the recent cards)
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
