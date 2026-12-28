import { expect, test } from "@playwright/test";
import { readingMinutes } from "../../src/lib/paths";
import { itemPath } from "../../src/lib/routes";
import { chipTests, promptFences, promptPosts, readTimePosts, wideTests } from "./from-content";

// r12 direction B, as Yotam picked it: the article reaches almost to the sidebar (one gutter between them), the read
// time counts prose only, and a prompt shown with its hard-wrapped lines joined still copies its exact source text.
// The tests are listed in from-content.ts, so unpublishing one does not turn these red.

for (const t of wideTests) {
  test(t.title, async ({ page }) => {
    await page.setViewportSize({ width: t.width, height: 900 });
    await page.goto(t.path);
    const m = await page.evaluate(() => {
      const main = document.querySelector(".dr-main")!.getBoundingClientRect();
      const side = document.querySelector(".dr-side")!.getBoundingClientRect();
      const para = document.querySelector(".dr-body > p")!.getBoundingClientRect();
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      return { gap: (side.left - main.right) / rem, fill: para.width / main.width, sideTop: side.top, mainTop: main.top };
    });
    expect(m.gap, "gap between the article and the sidebar, in rem").toBeGreaterThan(0);
    expect(m.gap, "gap between the article and the sidebar, in rem").toBeLessThanOrEqual(3);
    expect(m.fill, "a paragraph spans the article column").toBeGreaterThan(0.98);
  });
}

for (const post of readTimePosts) {
  test("the read time counts prose only, not the code blocks", async ({ page }) => {
    const body = post.body;
    const all = Math.max(1, Math.round(body.split(/\s+/).filter(Boolean).length / 200));
    const prose = readingMinutes(body);
    expect(prose).toBeLessThan(all);
    await page.goto(itemPath(post));
    await expect(page.locator(".dr-byline .meta")).toContainText(`${prose} min read`);
  });
}

for (const post of promptPosts) {
  test("a prompt shows its lines joined, and Copy copies the source text exactly", async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ baseURL, viewport: { width: 375, height: 812 }, permissions: ["clipboard-read", "clipboard-write"] });
    const page = await ctx.newPage();
    await page.goto(itemPath(post));
    const sources = promptFences(post.body);
    const prompts = page.locator('figure.dr-code[data-kind="prompt"]');
    await expect(prompts).toHaveCount(sources.length);
    let joined = 0;
    for (let i = 0; i < sources.length; i++) {
      const fig = prompts.nth(i);
      const shown = await fig.locator("pre code").evaluate((e) => e.textContent ?? "");
      if (shown !== sources[i]) joined++;
      await fig.locator(".dr-copy").click();
      await expect(fig.locator(".dr-copy")).toContainText("Copied");
      expect(await page.evaluate(() => navigator.clipboard.readText()), `prompt ${i + 1}`).toBe(sources[i]);
    }
    expect(joined, "at least one prompt is shown with its lines joined").toBeGreaterThan(0);
    await ctx.close();
  });
}

// The head card: the chip row sits above the title, never over it (phone screenshot, 390px, dark).
for (const t of chipTests) {
  test(t.title, async ({ page }) => {
    await page.emulateMedia({ colorScheme: t.scheme });
    await page.setViewportSize({ width: t.width, height: t.height });
    await page.goto(t.path);
    const m = await page.evaluate(() => {
      const chips = document.querySelector(".dr-chips")!.getBoundingClientRect();
      const h1 = document.querySelector("h1.dr-title")!.getBoundingClientRect();
      return { chipsBottom: chips.bottom, h1Top: h1.top };
    });
    expect(m.chipsBottom, "chip row bottom <= h1 top").toBeLessThanOrEqual(m.h1Top);
  });
}
