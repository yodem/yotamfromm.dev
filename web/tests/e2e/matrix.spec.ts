import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { modeOfPath, SCENE_OF } from "../../src/lib/modes";
import { PAGES, THEMES } from "./from-content";
import { watchConsole } from "./helpers";
import { YOUTUBE_EMBED } from "./overflow";

// The accessibility and layout matrix (v3: Hebrew and right-to-left; r12: the developer section is English and left-to-right). Runs once per viewport project (`phone` 375x812,
// `desktop` 1280x900): every page below x theme light|dark. Theme is set two ways: localStorage (every page)
// and `colorScheme` emulation with nothing stored (the home pages).
// Round 2: only the developer projects are published, so an item page is in the matrix only where its section has
// one (the stub-side philosopher-stub.spec covers a philosopher post and article in both themes).
async function check(page: Page, path: string, theme: string, errors: string[]) {
  const res = await page.goto(path);
  expect(res?.status()).toBe(200);
  const html = page.locator("html");
  const dev = modeOfPath(path) === "developer";
  await expect(html).toHaveAttribute("lang", dev ? "en" : "he");
  await expect(html).toHaveAttribute("dir", dev ? "ltr" : "rtl");
  await expect(html).toHaveAttribute("data-scene", SCENE_OF[modeOfPath(path) ?? "home"]);
  await expect(html).toHaveAttribute("data-theme", theme);

  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth, `horizontal scroll on ${path}`).toBeLessThanOrEqual(innerWidth);

  // A body YouTube embed is YouTube's own player markup, which we cannot change: axe checks our page around it, not
  // inside the cross-origin frame.
  const results = await new AxeBuilder({ page }).exclude(YOUTUBE_EMBED).analyze();
  const bad = results.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 4).map((n) => n.target.join(" ") + " | " + (n.any[0]?.message ?? "")).join(" ;; ")}`);
  expect(bad, `axe on ${path}`).toEqual([]);
  expect(errors, `console errors on ${path}`).toEqual([]);
}

test.describe("theme in localStorage", () => {
  for (const theme of THEMES) {
    for (const [name, path] of PAGES) {
      test(`${name} ${theme}`, async ({ browser, baseURL }, info) => {
        const ctx = await browser.newContext({ ...info.project.use, baseURL });
        await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
        const page = await ctx.newPage();
        const errors = watchConsole(page);
        await check(page, path, theme, errors);
        await ctx.close();
      });
    }
  }
});

test.describe("colorScheme emulation, nothing stored", () => {
  for (const theme of THEMES) {
    for (const [name, path] of PAGES.filter(([n]) => n.endsWith("home"))) {
      test(`${name} ${theme}`, async ({ browser, baseURL }, info) => {
        const ctx = await browser.newContext({ ...info.project.use, baseURL, colorScheme: theme });
        const page = await ctx.newPage();
        const errors = watchConsole(page);
        await check(page, path, theme, errors);
        await ctx.close();
      });
    }
  }
});
