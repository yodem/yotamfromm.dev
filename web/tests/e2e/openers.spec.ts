import AxeBuilder from "@axe-core/playwright";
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

test("/together/posts/: counts that never answer are given up after 8 seconds, and ?sort=read falls back", async ({ page }) => {
  await page.clock.install();
  await page.route(
    (url) => url.pathname === "/together/posts/",
    (route) => (route.request().method() === "HEAD" ? route.fulfill({ status: 200, headers: { "x-views": "1" } }) : route.fallback()),
  );
  let asked = 0;
  await page.route((url) => url.pathname.startsWith("/api/views"), () => void asked++);
  await page.goto("/together/posts/?sort=read");
  await expect.poll(() => asked).toBeGreaterThan(0);
  await page.clock.runFor(9000);
  await expect(page).toHaveURL(/\/together\/posts\/$/);
  await expect(radio(page, "החדשים")).toBeChecked();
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

// The site search (components/search): the words live in history.state, never in the address, and never leave the browser.
// An address may arrive with #q=; the page takes it off at once.

const SEARCH = {
  he: { path: "/search/", field: "חיפוש באתר", results: "תוצאות החיפוש", found: /נמצאו \d+ תוצאות|נמצאה תוצאה אחת/, failed: "החיפוש לא נטען", retry: "לנסות שוב", partial: "בינתיים רק לפי כותרות", loading: "טוען את הטקסטים", clear: "ניקוי החיפוש", nothing: "לא מצאתי" },
  en: { path: "/developer/search/", field: "Search the site", results: "Search results", found: /\d+ results? found/, failed: "The search did not load", retry: "Try again", partial: "Titles and summaries only", loading: "Loading the texts", clear: "Clear the search", nothing: "Nothing found" },
} as const;

const main = (page: Page) => page.locator("main");
const field = (page: Page, l: keyof typeof SEARCH) => main(page).getByRole("textbox", { name: SEARCH[l].field });
const status = (page: Page) => main(page).getByRole("status");
const hitLinks = (page: Page) => main(page).locator(".hit-title a");
const failure = (page: Page) => main(page).getByRole("alert");
const address = (words: string) => `#q=${encodeURIComponent(words)}`;
/** The words the page holds, and what the address shows of them. */
const held = (page: Page) => page.evaluate(() => [(history.state as { siteSearch?: string } | null)?.siteSearch ?? "", location.hash]);

for (const [l, word] of [["he", "תשובה"], ["en", "agent"]] as const) {
  test(`${SEARCH[l].path}: search shows results by part, announces the count and keeps the words out of the address`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(SEARCH[l].path);
    await expect(main(page).locator(".topics")).toHaveCount(3);
    await field(page, l).pressSequentially(word);
    await expect(status(page)).toHaveText(SEARCH[l].found);
    await expect(main(page).locator(".side")).toHaveCount(3);
    await expect(main(page).locator(".hit mark").first()).toBeVisible();
    await expect(field(page, l)).toBeFocused();
    expect(await held(page)).toEqual([word, ""]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    // links to results carry nothing of the search
    for (const href of await hitLinks(page).evaluateAll((as) => as.map((a) => a.getAttribute("href")!))) expect(href).toMatch(/^\/[a-z]+\/[a-z]+\/[^?#]+\/$/);
  });
}

test("/search/: a Hebrew search ignores points and finds the word behind a prefix", async ({ page }) => {
  await page.goto(`/search/${address("תשובה")}`);
  await expect(status(page)).toHaveText(SEARCH.he.found);
  const plain = await status(page).innerText();
  await expect(main(page).locator(".hit mark", { hasText: /^התשובה$/ }).first()).toBeAttached();
  await field(page, "he").fill("תְּשׁוּבָה");
  await expect.poll(() => held(page)).toEqual(["תְּשׁוּבָה", ""]);
  await expect(status(page)).toHaveText(plain);
});

test("search by keyboard: field, Enter to the results heading, Tab to the first result, and back from it", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/search/");
  await expect(field(page, "he")).toBeFocused();
  await page.keyboard.type("קאנט");
  await page.keyboard.press("Enter");
  await expect(main(page).getByRole("heading", { name: SEARCH.he.results })).toBeFocused();
  await expect(status(page)).toHaveText(SEARCH.he.found);
  await page.keyboard.press("Tab");
  await expect(hitLinks(page).first()).toBeFocused();
  const href = (await hitLinks(page).first().getAttribute("href"))!;
  await page.keyboard.press("Enter");
  await expect.poll(() => decodeURIComponent(new URL(page.url()).pathname)).toBe(decodeURIComponent(href));
  await page.goBack();
  await expect(field(page, "he")).toHaveValue("קאנט");
  await expect(hitLinks(page).first()).toHaveAttribute("href", href);
  expect(await held(page)).toEqual(["קאנט", ""]);
});

test("a shared search address shows the words, survives a reload, follows the hash and ignores another anchor", async ({ page }) => {
  await page.goto(`/developer/search/${address("worktree")}`);
  await expect(field(page, "en")).toHaveValue("worktree");
  await expect(status(page)).toHaveText(SEARCH.en.found);
  await expect(field(page, "en")).not.toBeFocused();
  await expect.poll(() => held(page)).toEqual(["worktree", ""]);
  await page.reload();
  await expect(field(page, "en")).toHaveValue("worktree");
  await expect(status(page)).toHaveText(SEARCH.en.found);
  await page.evaluate(() => (location.hash = "#main"));
  await expect(field(page, "en")).toHaveValue("worktree");
  await page.evaluate((h) => (location.hash = h), address("zzzzqqq"));
  await expect(field(page, "en")).toHaveValue("zzzzqqq");
  await expect(status(page)).toContainText(SEARCH.en.nothing);
  await expect.poll(() => held(page)).toEqual(["zzzzqqq", ""]);
});

test("search clear, topics and show more move the focus where the reader goes on", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/developer/search/");
  await main(page).locator("#side-developer .topics button").first().click();
  await expect(main(page).getByRole("heading", { name: SEARCH.en.results })).toBeFocused();
  await expect(status(page)).toHaveText(SEARCH.en.found);
  await main(page).getByRole("button", { name: SEARCH.en.clear }).click();
  await expect(field(page, "en")).toBeFocused();
  await expect(field(page, "en")).toHaveValue("");
  await expect(main(page).locator(".topics")).toHaveCount(3);
  expect(await held(page)).toEqual(["", ""]);
  await field(page, "en").fill("agent");
  const own = main(page).locator("#side-developer .hit-title a");
  await expect(own).toHaveCount(4);
  await main(page).locator("#side-developer .side-more").click();
  await expect(own).toHaveCount(12);
  await expect(own.nth(4)).toBeFocused();
});

test("search on a phone: one column, three counts that jump to a part and leave the address alone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/search/${address("תשובה")}`);
  await expect(main(page).locator("#side-philosopher .hit-title a")).toHaveCount(3);
  await main(page).locator(".jump a").nth(1).click();
  await expect(main(page).locator("#side-together")).toBeFocused();
  expect(await held(page)).toEqual(["תשובה", ""]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("search answers by titles while the text is on its way, and says so", async ({ page, context }) => {
  let release = () => {};
  const held = new Promise<void>((r) => (release = r));
  await context.route("**/search-index/text.json", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto(`/search/${address("תשובה")}`);
  await expect(status(page)).toContainText(SEARCH.he.partial);
  await expect(hitLinks(page).first()).toBeVisible();
  await field(page, "he").fill("placeholders"); // only inside texts
  await expect(status(page)).toContainText(SEARCH.he.loading);
  await expect(main(page)).not.toContainText(SEARCH.he.nothing);
  release();
  await expect(status(page)).toHaveText(SEARCH.he.found);
});

test("search with a slow file shows still panels and a loading line, then the results", async ({ page, context }) => {
  let release = () => {};
  const held = new Promise<void>((r) => (release = r));
  await context.route("**/search-index/meta.json", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto(`/search/${address("תשובה")}`);
  await expect(main(page).locator(".bars")).toHaveCount(3);
  await expect(status(page)).toContainText(SEARCH.he.loading);
  release();
  await expect(status(page)).toHaveText(SEARCH.he.found);
  await expect(main(page).locator(".bars")).toHaveCount(0);
});

test("search with a failed file says it failed, never that nothing was found, and a retry recovers", async ({ page, context }) => {
  await context.route("**/search-index/meta.json", (route) => route.abort());
  await page.goto(`/search/${address("תשובה")}`);
  await expect(failure(page)).toContainText(SEARCH.he.failed);
  await expect(main(page)).not.toContainText(SEARCH.he.nothing);
  await expect(field(page, "he")).toHaveValue("תשובה");
  await context.unroute("**/search-index/meta.json");
  await failure(page).getByRole("button", { name: SEARCH.he.retry }).click();
  await expect(status(page)).toHaveText(SEARCH.he.found);
  await expect(failure(page)).toHaveCount(0);
});

test("search with only the text file failed keeps the title results and offers the retry", async ({ page, context }) => {
  await context.route("**/search-index/text.json", (route) => route.fulfill({ status: 500 }));
  await page.goto(`/search/${address("תשובה")}`);
  await expect(failure(page)).toContainText(SEARCH.he.failed);
  await expect(hitLinks(page).first()).toBeVisible();
  await expect(status(page)).not.toContainText(SEARCH.he.partial);
  await field(page, "he").fill("placeholders");
  await expect(hitLinks(page)).toHaveCount(0);
  await expect(failure(page)).toContainText(SEARCH.he.failed);
  await expect(main(page)).not.toContainText(SEARCH.he.nothing);
  await context.unroute("**/search-index/text.json");
  await failure(page).getByRole("button", { name: SEARCH.he.retry }).click();
  await expect(status(page)).toHaveText(SEARCH.he.found);
  await expect(failure(page)).toHaveCount(0);
});

test("a search that finds nothing suggests the near word, and the suggestion runs", async ({ page }) => {
  await page.goto(`/search/${address("שלוום")}`);
  await expect(status(page)).toHaveText("לא מצאתי ״שלוום״");
  await main(page).locator(".note-row button").click();
  await expect(field(page, "he")).toHaveValue("שלום");
  await expect(status(page)).toHaveText(SEARCH.he.found);
});

test("search without script: the words say so, the indexes and tags are there, and nothing is sent", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/search/");
  await expect(main(page).locator(".search-noscript p")).toHaveText(/החיפוש צריך JavaScript/);
  await expect(main(page).locator(".lead")).toBeVisible();
  await expect(main(page).locator('.search-noscript a[href="/together/posts/"]')).toBeVisible();
  await expect(main(page).locator('.search-noscript a[href*="/tags/"]').first()).toBeVisible();
  await expect(main(page).locator("input")).toBeHidden();
  await expect(main(page).locator(".side").first()).toBeHidden();
  await ctx.close();
});

test("search: Enter before the script has loaded sends nothing and stays on the page", async ({ page }) => {
  await page.route("**/*.js", (route) => route.abort());
  await page.goto("/search/");
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  await field(page, "he").fill("תשובה");
  await field(page, "he").press("Enter");
  await page.waitForTimeout(500);
  expect(requests).toEqual([]);
  expect(page.url()).toMatch(/\/search\/$/);
  await expect(field(page, "he")).toHaveValue("תשובה");
});

test("no request of a search carries the words", async ({ page, context }) => {
  const seen: string[] = [];
  context.on("request", (r) => {
    // what goes over the wire: the address without its fragment, the body and the headers
    seen.push([r.url().split("#")[0], r.postData() ?? "", JSON.stringify(r.headers())].join(" "));
  });
  // a mark that is in no text, so only the query could carry it (an article's own words reach the Sefaria linker)
  const words = "רוזנצווייג zzqqx";
  await page.goto("/search/");
  await field(page, "he").pressSequentially(words);
  await field(page, "he").press("Enter");
  await expect(status(page)).toHaveText(SEARCH.he.found);
  await hitLinks(page).first().click();
  await expect(page).not.toHaveURL(/\/search\//);
  await page.waitForLoadState("networkidle");
  await page.goBack();
  await expect(field(page, "he")).toHaveValue(words);
  await page.waitForLoadState("networkidle");
  expect(seen.some((s) => s.includes("/search-index/text.json"))).toBe(true);
  expect(seen.filter((s) => s.includes("zzqqx"))).toEqual([]);
});

test("search: an answer still on the way is never shown as the answer to the new words", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => {
    const send = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (this: Worker, message: { type?: string; query?: string }) {
      if (message.type === "search" && message.query === "agent") setTimeout(() => send.call(this, message), 2000);
      else send.call(this, message);
    } as typeof send;
  });
  await page.goto("/developer/search/");
  await field(page, "en").fill("worktree");
  await expect(status(page)).toHaveText(SEARCH.en.found);
  const counts = await main(page).locator(".side-head p").count();
  expect(counts).toBeGreaterThan(0);
  // what the panels showed when they first turned busy, and how long until they stopped showing the old results
  await page.evaluate(() => {
    const seen = ((window as unknown as { seen: { counts?: number; bars?: number; after?: number } }).seen = {} as { counts?: number; bars?: number; after?: number });
    const panels = document.querySelector(".sides")!;
    let from = 0;
    new MutationObserver(() => {
      if (!from && panels.getAttribute("aria-busy") === "true") {
        from = performance.now();
        seen.counts = panels.querySelectorAll(".side-head p").length;
        seen.bars = panels.querySelectorAll(".bars").length;
      }
      if (from && seen.after === undefined && panels.querySelector(".bars")) seen.after = performance.now() - from;
    }).observe(panels, { attributes: true, childList: true, subtree: true });
  });
  await field(page, "en").fill("agent");
  await expect(main(page).locator(".bars")).toHaveCount(3);
  await expect(main(page).locator(".hit")).toHaveCount(0);
  await expect(main(page).locator(".side-head p")).toHaveCount(0);
  await expect(status(page)).toHaveText("Searching…");
  const seen = await page.evaluate(() => (window as unknown as { seen: { counts: number; bars: number; after: number } }).seen);
  expect([seen.bars, seen.counts], "nothing moves for the first frame").toEqual([0, counts]);
  expect(seen.after, "then the old results give way at once").toBeLessThan(300);
  await expect(status(page)).toHaveText(SEARCH.en.found);
  await expect(main(page).locator(".sides")).not.toHaveAttribute("aria-busy");
});

test("search: words typed just before leaving are not written into the next page", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.clock.install();
  await page.goto("/developer/search/");
  await field(page, "en").fill("agent");
  await page.clock.runFor(500);
  await expect(hitLinks(page).first()).toBeVisible();
  await page.clock.pauseAt(new Date(Date.now() + 60_000));
  await field(page, "en").fill("worktree");
  await hitLinks(page).first().click();
  await page.clock.runFor(60);
  await expect(page).not.toHaveURL(/\/search\//);
  await page.clock.runFor(1000);
  expect(await held(page)).toEqual(["", ""]);
});

for (const path of ["/search/", "/developer/search/"]) {
  test(`${path}: the search page is not for indexes or agents`, async ({ page, request }) => {
    const res = await page.goto(path);
    expect(res!.status()).toBe(200);
    expect(res!.headers()["link"] ?? "").not.toMatch(/text\/(markdown|plain)/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('link[rel="alternate"][type="text/markdown"], link[rel="alternate"][type="text/plain"]')).toHaveCount(0);
    await expect(page.locator(".guide-avatar")).toHaveCount(0);
    await expect(page.locator(".crumbs")).toBeVisible();
    expect(await (await request.get("/sitemap.xml")).text()).not.toContain("/search/");
  });
}

for (const theme of ["light", "dark"] as const) {
  test(`search pages: axe 0 at start, with results and with nothing, in ${theme}`, async ({ browser, baseURL }) => {
    const ctx = await browser.newContext({ baseURL, viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
    await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
    const page = await ctx.newPage();
    for (const path of ["/search/", `/search/${address("תשובה")}`, `/developer/search/${address("agent")}`, `/developer/search/${address("zzzzqqq")}`]) {
      await page.goto(path);
      await page.reload();
      await expect(page.locator(".bars")).toHaveCount(0);
      if (path.includes("#")) await expect(status(page)).not.toHaveText("");
      const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), path).toEqual([]);
    }
    await ctx.close();
  });
}
