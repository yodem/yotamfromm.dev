import { expect, test, type Page } from "@playwright/test";
import { INDEX_STEP } from "../../src/components/ui/index-step";
import { categoriesOf, categoryItems, developerWriting, modeTagItems, philosopherPosts, seriesOf, tagsOf, togetherPosts } from "../../src/lib/content";
import { categoryPath, modeTagPath, seriesPath, tagPath } from "../../src/lib/routes";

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

// The sort control above a section's index (components/ui/SortedList.tsx). The bare server has view counts off; where a
// test needs them, the proxy's x-views header and /api/views are answered here.

const SORTS = [
  { path: "/together/posts/", list: "#posts-list", legend: "מיון", newest: "החדשים", oldest: "הישנים", read: "הנקראים ביותר", said: "המיון עכשיו: הישנים", next: "ArrowLeft" },
  { path: "/developer/projects/", list: "#projects-list", legend: "Sort", newest: "Newest", oldest: "Oldest", read: "Most read", said: "Sorted by: Oldest", next: "ArrowRight" },
] as const;

const order = (page: Page, list: string) => page.locator(`${list} > li .card-title a`).evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
const visible = (page: Page, list: string) => page.locator(`${list} > li:visible .card-title a`).evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
const radio = (page: Page, name: string) => page.getByRole("radio", { name, exact: true });

/** View counts on, with these numbers (by position in the newest-first list); the positions in `failed` get none back.
 * Returns the count requests made. */
async function withViews(page: Page, path: string, views: Record<number, number>, failed: number[] = []) {
  await page.goto(path);
  const newest = await page.locator("main .card-grid[id] > li .card-title a").evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
  const counts = new Map(newest.map((href, i) => [href.split("/").filter(Boolean).pop()!, views[i] ?? 0]));
  const missing = new Set(failed.map((i) => newest[i].split("/").filter(Boolean).pop()!));
  const requests: string[] = [];
  await page.route(
    (url) => url.pathname === path,
    (route) => (route.request().method() === "HEAD" ? route.fulfill({ status: 200, headers: { "x-views": "1" } }) : route.fallback()),
  );
  await page.route(
    (url) => url.pathname.startsWith("/api/views"),
    (route) => {
      const keys = new URL(route.request().url()).searchParams.get("items")?.split(",") ?? [];
      if (route.request().method() !== "GET") return route.fulfill({ json: { views: 1 } });
      requests.push(route.request().url());
      return route.fulfill({ json: { counts: Object.fromEntries(keys.filter((k) => !missing.has(k.split("/")[1])).map((k) => [k, counts.get(k.split("/")[1]) ?? 0])) } });
    },
  );
  await page.reload();
  return { newest, requests };
}

for (const s of SORTS) {
  test(`${s.path}: oldest reverses the list, says so once, and survives a reload and back from an item`, async ({ page }) => {
    await page.goto(`${s.path}?x=1#top`);
    await expect(page.getByRole("group", { name: s.legend })).toBeVisible();
    await expect(radio(page, s.newest)).toBeChecked();
    const newest = await order(page, s.list);
    const oldest = [...newest].reverse();
    await expect(page.getByRole("status").filter({ hasText: s.said })).toHaveCount(0);
    await radio(page, s.oldest).click();
    await expect.poll(() => order(page, s.list)).toEqual(oldest);
    expect(await visible(page, s.list)).toEqual(oldest.slice(0, INDEX_STEP));
    await expect(radio(page, s.oldest)).toBeFocused();
    await expect(page.getByRole("status").filter({ hasText: s.said })).toHaveCount(1);
    expect(new URL(page.url()).search).toBe("?x=1&sort=oldest");
    expect(new URL(page.url()).hash).toBe("#top");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${s.path}$`));

    await page.reload();
    await expect(radio(page, s.oldest)).toBeChecked();
    await expect.poll(() => order(page, s.list)).toEqual(oldest);

    await page.locator(`${s.list} > li .card-title a`).first().click();
    await expect(page).toHaveURL(new RegExp(`${oldest[0]}$`));
    await page.goBack();
    await expect(radio(page, s.oldest)).toBeChecked();
    await expect.poll(() => order(page, s.list)).toEqual(oldest);

    await radio(page, s.newest).click();
    await expect.poll(() => order(page, s.list)).toEqual(newest);
    expect(new URL(page.url()).search).toBe("?x=1");
  });

  test(`${s.path}: the arrow keys move along the row and choose`, async ({ page }) => {
    await page.goto(s.path);
    const newest = await order(page, s.list);
    await expect(radio(page, s.newest)).toBeEnabled();
    await radio(page, s.newest).focus();
    await page.keyboard.press(s.next);
    await expect(radio(page, s.oldest)).toBeChecked();
    await expect(radio(page, s.oldest)).toBeFocused();
    await expect.poll(() => order(page, s.list)).toEqual([...newest].reverse());
  });

  test(`${s.path}: without view counts there is no most read, and asking for it or for an unknown order gives newest`, async ({ page }) => {
    await page.goto(s.path);
    const newest = await order(page, s.list);
    await expect(page.locator(".sort input")).toHaveCount(2);
    await page.goto(`${s.path}?sort=read`);
    await expect(page).toHaveURL(new RegExp(`${s.path}$`));
    await expect(radio(page, s.newest)).toBeChecked();
    expect(await order(page, s.list)).toEqual(newest);
    await page.goto(`${s.path}?sort=title`);
    await expect(radio(page, s.newest)).toBeEnabled();
    await expect(radio(page, s.newest)).toBeChecked();
    expect(await order(page, s.list)).toEqual(newest);
  });

  test(`${s.path}: most read orders by the counts already loaded, ties newest first`, async ({ page }) => {
    const { newest, requests } = await withViews(page, s.path, { 2: 5, 4: 9, 6: 5 });
    await expect(radio(page, s.read)).toBeVisible();
    const loaded = requests.length;
    await radio(page, s.read).click();
    const top = [newest[4], newest[2], newest[6]];
    const read = [...top, ...newest.filter((h) => !top.includes(h))];
    await expect.poll(() => order(page, s.list)).toEqual(read);
    expect(new URL(page.url()).search).toBe("?sort=read");
    expect(loaded).toBe(1);
    expect(requests.length, "no request beyond the cards' own").toBe(loaded);
    await page.reload();
    await expect(radio(page, s.read)).toBeChecked();
    await expect.poll(() => order(page, s.list)).toEqual(read);
  });

  test(`${s.path}: with no viewed item most read is not offered`, async ({ page }) => {
    const { newest, requests } = await withViews(page, s.path, {});
    await page.goto(`${s.path}?sort=read`);
    await expect.poll(() => requests.length).toBeGreaterThan(1);
    await expect(page).toHaveURL(new RegExp(`${s.path}$`));
    await expect(radio(page, s.read)).toHaveCount(0);
    expect(await order(page, s.list)).toEqual(newest);
  });

  test(`${s.path}: the sort row holds one line at 375, each choice a full tap target`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await withViews(page, s.path, { 0: 1, 1: 1, 2: 1 });
    await expect(radio(page, s.read)).toBeVisible();
    const boxes = await page.locator(".sort-pick").evaluateAll((ls) => ls.map((l) => l.getBoundingClientRect().toJSON() as DOMRect));
    expect(boxes).toHaveLength(3);
    expect(new Set(boxes.map((b) => Math.round(b.top))).size).toBe(1);
    for (const b of boxes) {
      expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(44);
      expect(b.left).toBeGreaterThanOrEqual(0);
      expect(b.right).toBeLessThanOrEqual(375);
    }
    expect(await page.locator(".sort-pick span").evaluateAll((ss) => ss.every((el) => el.getClientRects().length === 1))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test(`${s.path}: without script there is no sort control`, async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ baseURL, javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(`${s.path}?sort=oldest`);
    await expect(page.locator(".sort")).toBeHidden();
    await expect(page.locator(`${s.list} > li`).first()).toBeVisible();
    await ctx.close();
  });
}

test("/together/posts/: a sort folds the list back to the first cards of the new order", async ({ page }) => {
  expect(togetherPosts().length, "this test needs more than two steps of together posts").toBeGreaterThan(2 * INDEX_STEP);
  await page.goto("/together/posts/");
  const newest = await order(page, "#posts-list");
  await page.locator(".more-items button").click();
  await expect(page.locator("#posts-list > li:visible")).toHaveCount(2 * INDEX_STEP);
  await radio(page, "הישנים").click();
  await expect(page.locator("#posts-list > li:visible")).toHaveCount(INDEX_STEP);
  expect(await visible(page, "#posts-list")).toEqual([...newest].reverse().slice(0, INDEX_STEP));
  await expect(page.locator(".more-items button")).toContainText(String(INDEX_STEP));
  await page.locator(".more-items button").click();
  await expect(page.locator("#posts-list > li").nth(INDEX_STEP).locator("a").first()).toBeFocused();
});

test("/together/posts/: cards that move do not play the entrance again", async ({ page }) => {
  await page.goto("/together/posts/");
  await expect(radio(page, "הישנים")).toBeEnabled();
  const rising = () =>
    page.evaluate(() => document.getAnimations().filter((a) => (a as CSSAnimation).animationName === "rise-in" && (a.effect as KeyframeEffect).target?.closest("#posts-list")).length);
  await expect.poll(rising).toBe(0);
  const after = await page.evaluate(async () => {
    (document.querySelector('.sort input[value="oldest"]') as HTMLInputElement).click();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return document.getAnimations().filter((a) => (a as CSSAnimation).animationName === "rise-in" && (a.effect as KeyframeEffect).target?.closest("#posts-list")).length;
  });
  await expect(radio(page, "הישנים")).toBeChecked();
  expect(after).toBe(0);
});

test("a two-item category offers most read when one item has a view", async ({ page }) => {
  const category = categoriesOf("philosopher").find((c) => categoryItems("philosopher", c).length === 2);
  expect(category, "this test needs a philosopher category with exactly two items").toBeDefined();
  const path = categoryPath("philosopher", category!)!;
  const { newest } = await withViews(page, path, { 1: 4 });
  await radio(page, "הנקראים ביותר").click();
  await expect.poll(() => order(page, "#category-list")).toEqual([...newest].reverse());
});

test("/together/posts/: counts that did not load count as zero, and most read is still offered", async ({ page }) => {
  const { newest } = await withViews(page, "/together/posts/", { 3: 7 }, [0, 5]);
  await radio(page, "הנקראים ביותר").click();
  await expect.poll(() => order(page, "#posts-list")).toEqual([newest[3], ...newest.filter((_, i) => i !== 3)]);
});

test("the sort control is on section, category and mode tag indexes, and nowhere else", async ({ page }) => {
  const category = categoriesOf("philosopher").find((c) => categoryItems("philosopher", c).length > 1)!;
  const with_ = ["/developer/blog/", "/developer/projects/", "/together/posts/", "/philosopher/blog/", "/philosopher/articles/", categoryPath("philosopher", category)!, longTag.path];
  for (const path of with_) {
    await page.goto(path);
    await expect(page.locator(".sort"), path).toHaveCount(1);
    await expect(page.locator(".sort"), path).toBeVisible();
  }
  const tag = tagsOf("together")[0];
  const without = ["/developer/", "/together/", "/philosopher/", "/together/series/", seriesPath("together", seriesOf("together")[0])!, tagPath(tag)];
  for (const path of without) {
    await page.goto(path);
    await expect(page.locator("main"), path).toBeVisible();
    await expect(page.locator(".sort"), path).toHaveCount(0);
  }
});
