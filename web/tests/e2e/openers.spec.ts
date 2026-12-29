import { expect, test } from "@playwright/test";
import { INDEX_STEP } from "../../src/components/ui/index-step";
import { developerWriting, modeTagItems, philosopherPosts, tagsOf, togetherPosts } from "../../src/lib/content";
import { modeTagPath } from "../../src/lib/routes";

// The section openers (components/scene/SceneHead.tsx): one component on the three mode homes, the picture beside the words
// from 64rem and above them on a phone, the newest piece only there. And the long indexes: twelve cards, then more.

const HOMES = [
  { path: "/philosopher/", seat: "philosopher" },
  { path: "/together/", seat: "together" },
  { path: "/developer/", seat: "developer" },
] as const;

for (const { path, seat } of HOMES) {
  test(`${path}: opens at its seat, the next section shows under it, and the newest piece is not repeated`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(path);
    const scene = page.locator("main .scene");
    await expect(scene).toHaveCount(1);
    await expect(scene).toHaveAttribute("data-seat", seat);
    await expect(scene.locator("h1")).toHaveCount(1);
    expect(await scene.locator("img").evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth))).toBeGreaterThan(0);
    const box = (await scene.boundingBox())!;
    expect(box.y + box.height, "the next section starts inside the first screen").toBeLessThan(860);
    const href = await scene.locator("a.scene-cta").getAttribute("href");
    await expect(page.locator(`main .card a[href="${href}"]`)).toHaveCount(0);
    await expect(page.locator("main .guide-hint-slot")).toHaveCount(0);
  });

  test(`${path}: on a phone the picture is above the words and nothing overflows`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(path);
    const pic = (await page.locator(".scene-pic").boundingBox())!;
    const title = (await page.locator(".scene-title").boundingBox())!;
    expect(title.y).toBeGreaterThanOrEqual(pic.y + pic.height - 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}

// the longest tag of any mode: a tag page is a long index too
const [longTag] = (["developer", "philosopher", "together"] as const)
  .flatMap((mode) => tagsOf(mode).map((tag) => ({ path: modeTagPath(mode, tag), total: modeTagItems(mode, tag).length, list: "#tag-list" })))
  .sort((a, b) => b.total - a.total);
const INDEXES = [
  { path: "/philosopher/blog/", total: philosopherPosts().length, list: "#posts-list" },
  { path: "/together/posts/", total: togetherPosts().length, list: "#posts-list" },
  { path: "/developer/blog/", total: developerWriting().length, list: "#posts-list" },
  longTag,
];

for (const { path, total, list } of INDEXES) {
  test(`${path}: shows ${INDEX_STEP} cards, then more on a press, with the focus on the first new one`, async ({ page }) => {
    test.skip(total <= INDEX_STEP, "the index is short");
    await page.goto(path);
    const cards = page.locator(`${list} > li`);
    await expect(cards).toHaveCount(total); // all of them are in the page
    await expect(page.locator(`${list} > li:visible`)).toHaveCount(INDEX_STEP);
    const button = page.locator(".more-items button");
    const next = Math.min(INDEX_STEP, total - INDEX_STEP);
    await expect(button).toContainText(String(next));
    await button.click();
    await expect(page.locator(`${list} > li:visible`)).toHaveCount(INDEX_STEP + next);
    await expect(cards.nth(INDEX_STEP).locator("a").first()).toBeFocused();
    for (let shown = INDEX_STEP + next; shown < total; shown += INDEX_STEP) await button.click();
    await expect(page.locator(`${list} > li:visible`)).toHaveCount(total);
    await expect(button).toHaveCount(0);
  });

  test(`${path}: without script every card shows and there is no button`, async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ baseURL, javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(path);
    await expect(page.locator(`${list} > li:visible, .card-grid > li:visible`).first()).toBeVisible();
    expect(await page.locator(`${list} > li`).evaluateAll((ls) => ls.filter((l) => l.getBoundingClientRect().height > 0).length)).toBe(total);
    await expect(page.locator(".more-items button")).toBeHidden();
    await ctx.close();
  });
}

for (const width of [390, 1440]) {
  test(`the index heads: no guide hint, and one distance to the first block, at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const gaps: Record<string, number> = {};
    for (const path of ["/philosopher/blog/", "/philosopher/articles/", "/philosopher/series/", "/together/posts/", "/together/series/", "/developer/blog/", "/developer/projects/"]) {
      await page.goto(path);
      await expect(page.locator(".guide-hint-slot"), path).toHaveCount(0);
      gaps[path] = await page.locator("main .scene").evaluate((s) => Math.round(s.nextElementSibling!.getBoundingClientRect().top - s.getBoundingClientRect().bottom));
    }
    expect(new Set(Object.values(gaps)).size, JSON.stringify(gaps)).toBe(1);
  });
}

test("the newsletter on a mode home is never wider than the reading measure", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  for (const { path } of HOMES) {
    await page.goto(path);
    const { form, measure } = await page.evaluate(() => ({
      form: document.querySelector(".slot-subscribe .subscribe")!.getBoundingClientRect().width,
      measure: 40 * parseFloat(getComputedStyle(document.documentElement).fontSize),
    }));
    expect(form, path).toBeLessThanOrEqual(measure);
  }
});
