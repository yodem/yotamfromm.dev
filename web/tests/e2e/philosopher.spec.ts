import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { leadPiece } from "../../src/components/philosopher/order";
import { modeReading, philosopherArticles, philosopherPosts } from "../../src/lib/content";
import { PHILOSOPHER_NAV } from "../../src/lib/modes";
import { itemPath } from "../../src/lib/routes";
import { stubSefaria, watchConsole } from "./helpers";

// R2 philosopher side (P1-P4, P8, A1; P1's square surfaces are replaced by r4 H4-10, rounded): the lead is never the Talmud piece, the nav has no category
// links, a real blog index, articles in chapters with a working chapter contents, covers in every listing.
// Runs on the bare server (published content only); each check follows what is published.

const THEMES = ["light", "dark"] as const;

async function axe(page: Page, path: string) {
  const results = await new AxeBuilder({ page }).analyze();
  const bad = results.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" ;; ")}`);
  expect(bad, `axe on ${path}`).toEqual([]);
}

test("P2/P3: the section nav is home (r14), overview, blog, articles, then shared links; no category links", async ({ page }) => {
  await page.goto("/philosopher/");
  const nav = page.locator(".section-nav").first();
  const hrefs = await nav.locator("a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(hrefs[0]).toBe("/");
  expect(hrefs.slice(1, 1 + PHILOSOPHER_NAV.length)).toEqual(PHILOSOPHER_NAV.map((n) => n.href));
  expect(hrefs.some((h) => h?.includes("/category/"))).toBe(false);
});

test("P2: the masthead lead is the order.ts lead, never the Talmud piece when another exists", async ({ page }) => {
  const all = modeReading("philosopher");
  test.skip(!all.length, "nothing published on the philosopher side");
  const lead = leadPiece(all)!;
  await page.goto("/philosopher/");
  await expect(page.locator(".scene-lead a.scene-cta")).toHaveAttribute("href", itemPath(lead));
  if (all.some((i) => i.category !== "talmud")) expect(lead.category).not.toBe("talmud");
});

test("P3: /philosopher/blog/ lists the posts with their covers, and the series as entry points", async ({ page }) => {
  const res = await page.goto("/philosopher/blog/");
  expect(res?.status()).toBe(200);
  await expect(page.locator("h1")).toHaveText("בלוג");
  const posts = philosopherPosts();
  await expect(page.locator(".ph-blog-posts .card")).toHaveCount(posts.length);
  await expect(page.locator(".ph-blog-posts .card .card-cover")).toHaveCount(posts.length);
  await expect(page.locator('.section-nav a[href="/philosopher/blog/"]').first()).toHaveAttribute("aria-current", "page");
});

test("H4-10: the philosopher body is rounded (opener, cards, buttons, inputs); buttons are pills", async ({ page }) => {
  await page.goto("/philosopher/");
  const radii = await page.evaluate(() =>
    [...document.querySelectorAll("main .scene, main .card, main .btn, main input")].map((e) => ({
      cls: (e as HTMLElement).className,
      r: getComputedStyle(e).borderRadius,
    })),
  );
  expect(radii.length).toBeGreaterThan(0);
  expect(radii.filter((x) => x.r === "0px" || x.r.split(" ").some((v) => parseFloat(v) === 0))).toEqual([]);
  // a pill: the radius is at least half the button's height
  const pills = await page.evaluate(() =>
    [...document.querySelectorAll("main .btn")].map((e) => parseFloat(getComputedStyle(e).borderStartStartRadius) >= e.getBoundingClientRect().height / 2),
  );
  expect(pills.length).toBeGreaterThan(0);
  expect(pills.every(Boolean)).toBe(true);
});

test("P4: an article reads in chapters: contents with anchors to its own headings, the current one marked", async ({ page }) => {
  const article = philosopherArticles().find((a) => (a.body.match(/^#{1,3} \S/gm) ?? []).length >= 2);
  test.skip(!article, "no published article with two or more chapters");
  await page.goto(itemPath(article!));
  const links = page.locator(".ph-chapters .ph-chapter > a");
  expect(await links.count()).toBeGreaterThanOrEqual(2);
  for (const href of await links.evaluateAll((as) => as.map((a) => a.getAttribute("href")!))) {
    await expect(page.locator(`.read-body ${href}`)).toHaveCount(1);
  }
  // one h1 (the title): the body's own top level is re-levelled to h2
  await expect(page.locator("main h1")).toHaveCount(1);
  const last = links.last();
  await last.click();
  await expect(last).toHaveAttribute("aria-current", "location");
  await expect(page.locator('.ph-chapters [aria-current="location"]')).toHaveCount(1);
});

test("A1: the home and the articles index show each item's cover", async ({ page }) => {
  for (const path of ["/philosopher/", "/philosopher/articles/"]) {
    await page.goto(path);
    const cards = await page.locator(".card-grid .card").count();
    await expect(page.locator(".card-grid .card .card-cover")).toHaveCount(cards);
  }
});

test("P8: the interests block stays", async ({ page }) => {
  test.skip(!modeReading("philosopher").length, "nothing published on the philosopher side");
  await page.goto("/philosopher/");
  await expect(page.locator(".ph-interests")).toHaveCount(1);
});

for (const theme of THEMES) {
  for (const path of ["/philosopher/blog/", ...philosopherArticles().slice(0, 1).map(itemPath)]) {
    test(`A2: axe 0 serious and no phone overflow on ${path} (${theme})`, async ({ browser, baseURL }) => {
      const ctx = await browser.newContext({ baseURL, viewport: { width: 375, height: 812 } });
      await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await stubSefaria(ctx); // the real linker is sefaria.spec.ts's job; Sefaria may refuse a CI machine
      const page = await ctx.newPage();
      const errors = watchConsole(page);
      expect((await page.goto(path))?.status()).toBe(200);
      const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
      expect(sw).toBeLessThanOrEqual(iw);
      await axe(page, path);
      expect(errors).toEqual([]);
      await ctx.close();
    });
  }
}
