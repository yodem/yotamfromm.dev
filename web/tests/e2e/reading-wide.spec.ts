import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { developerWriting, philosopherArticles, philosopherPosts, togetherPosts } from "../../src/lib/content";
import { itemPath } from "../../src/lib/routes";
import { noted } from "./from-content";

// R4 H4-11 (wide screens use the width), superseded by r6 G9/G10 (the whole width, fluid; the side columns fill the
// space around the running text), r6 G22 (יחד posts in the reading style) and H4-12 (running text is justified).
// Runs on the bare server, so every check follows what is published and skips when a side has nothing to show.

const REM = 16;
const piece = philosopherArticles()[0] ?? philosopherPosts()[0];
const align = (page: Page, sel: string) => page.locator(sel).first().evaluate((el) => getComputedStyle(el).textAlign);
const width = async (page: Page, sel: string) => (await page.locator(sel).first().boundingBox())!.width;

// r6 G10: the layout's columns (chapter contents, body, aside) together span at least 85% of the cover's width; the
// layout box itself is always 100% wide, so the union of its children is what is measured.
const spanOfColumns = (page: Page) =>
  page.evaluate(() => {
    const kids = [...document.querySelectorAll(".read-layout > *")].map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0);
    const cover = document.querySelector(".read-figure")!.getBoundingClientRect();
    const left = Math.min(...kids.map((r) => r.left));
    const right = Math.max(...kids.map((r) => r.right));
    return { span: right - left, cover: cover.width };
  });
const contentWidth = (page: Page) =>
  page.locator("main").first().evaluate((el) => {
    const s = getComputedStyle(el);
    return el.getBoundingClientRect().width - parseFloat(s.paddingInlineStart) - parseFloat(s.paddingInlineEnd);
  });
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

for (const vw of [1440, 1920, 2560]) {
  test.describe(`r6 G10 philosopher article at ${vw}`, () => {
    test.use({ viewport: { width: vw, height: 1000 } });
    test("r13: contents, text and footnotes sit together, centred, the text at an essay's measure", async ({ page }) => {
      test.skip(!noted, "no philosopher piece with chapters and footnotes published");
      await page.goto(itemPath(noted!));
      // the article column is 0.9 x --measure (36rem); the contents and the footnotes are one gap away on each side
      const main = await width(page, ".read-main");
      expect(main).toBeGreaterThan(34 * REM - 1);
      expect(main).toBeLessThanOrEqual(37 * REM + 1);
      const gaps = await page.evaluate(() => {
        const g = (s: string) => document.querySelector(s)!.getBoundingClientRect();
        const c = g(".ph-contents-col"), m = g(".read-main"), a = g(".read-aside");
        return { start: c.left - m.right, end: m.left - a.right, outerStart: innerWidth - c.right, outerEnd: a.left };
      });
      expect(gaps.start, "contents to text").toBeLessThanOrEqual(4 * REM);
      expect(gaps.end, "text to footnotes").toBeLessThanOrEqual(4 * REM);
      expect(Math.abs(gaps.start - gaps.end)).toBeLessThanOrEqual(2);
      expect(Math.abs(gaps.outerStart - gaps.outerEnd), "the three columns are centred").toBeLessThanOrEqual(2 * REM);
      expect(await noSideScroll(page)).toBe(true);
    });
  });
}

test.describe("H4-12 philosopher article at 1440", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test("body paragraphs are justified, headings stay start-aligned; axe-clean", async ({ page }) => {
    test.skip(!piece, "no philosopher article or post published");
    await page.goto(itemPath(piece!));
    expect(await align(page, ".read-body > p")).toBe("justify");
    const last = await page.locator(".read-body > p").first().evaluate((el) => getComputedStyle(el).textAlignLast);
    expect(["start", "right"]).toContain(last);
    expect(await align(page, ".read-title")).not.toBe("justify");
    if (await page.locator(".read-body h2").count()) expect(await align(page, ".read-body h2")).not.toBe("justify");
    const results = await new AxeBuilder({ page }).analyze();
    const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id);
    expect(bad).toEqual([]);
  });
});

// r6 G9: no centred max-width page. The content box is the viewport less ~2.5% gutters, and a card grid grows its
// columns with the width (4 tracks at 1440, 5 at 1920, 7 at 2560; collapsed auto-fit tracks still count).
const TRACKS: Record<number, number> = { 1440: 4, 1920: 5, 2560: 7 };
for (const vw of [1440, 1920, 2560]) {
  test.describe(`r6 G9 pages use the whole width at ${vw}`, () => {
    test.use({ viewport: { width: vw, height: 1000 } });
    for (const path of ["/philosopher/", "/developer/", "/together/", "/philosopher/articles/", "/together/posts/", "/developer/blog/"]) {
      test(`${path}: content spans the viewport less the gutters`, async ({ page }) => {
        await page.goto(path);
        expect(await contentWidth(page)).toBeGreaterThanOrEqual(vw * 0.9);
        expect(await noSideScroll(page)).toBe(true);
      });
    }
    test("an index's card grid grows its columns with the width", async ({ page }) => {
      await page.goto("/philosopher/articles/");
      const grid = page.locator(".card-grid").first();
      test.skip(!(await grid.count()), "no articles published");
      const n = await grid.evaluate((el) => el.children.length);
      test.skip(n < 3, "fewer than three cards: the grid keeps a card's size");
      const cols = await grid.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
      expect(cols).toBeGreaterThanOrEqual(TRACKS[vw]);
      expect((await grid.boundingBox())!.width).toBeGreaterThanOrEqual((await contentWidth(page)) - 1);
    });
  });
}

// r6 G22: a יחד post reads like the philosopher's blog, not a file: the reading layout, justified prose, no file tab
// or ".md" in its chrome (head, cards), tags without the mono "#".
test.describe("r6 G22 together post at 1440", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test("the reading layout, no file look", async ({ page }) => {
    const bt = togetherPosts()[0];
    test.skip(!bt, "no together post published");
    await page.goto(itemPath(bt!));
    await expect(page.locator("article.read .read-layout .read-main .read-body")).toHaveCount(1);
    expect(await align(page, ".read-body > p")).toBe("justify");
    // A chaptered post keeps its aside only for footnotes (the next part moves to the end of reading, TogetherPost), so
    // one side column can be empty (kant-songs-gadfly-chorus, 2026-11-06). The body is centred in the layout and the
    // widest column, mirrored around it, spans the cover, with or without the aside.
    const m = await page.evaluate(() => {
      const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      const body = box(".read-main");
      const lay = box(".read-layout");
      const mid = body.left + body.width / 2;
      const reach = Math.max(
        ...[...document.querySelectorAll(".read-layout > *")].map((el) => el.getBoundingClientRect()).filter((r) => r.width > 0)
          .map((r) => Math.max(Math.abs(r.left - mid), Math.abs(r.right - mid))),
      );
      return { off: Math.abs(mid - (lay.left + lay.width / 2)), span: 2 * reach, cover: box(".read-figure").width };
    });
    expect(m.off, "body centred in the layout").toBeLessThanOrEqual(2);
    expect(m.span).toBeGreaterThanOrEqual(m.cover * 0.85);
    const visibleTabs = await page.locator(".card-tab").evaluateAll((els) => els.filter((e) => getComputedStyle(e).display !== "none").length);
    expect(visibleTabs).toBe(0);
    // the chrome, not the prose (a post may well mention CLAUDE.md): the head and the cards
    const chrome = (await page.locator(".bt-read-head, .read-next .card").allInnerTexts()).join("\n");
    expect(chrome).not.toMatch(/\b[\w-]+\.md\b/);
    expect(chrome).not.toMatch(/README/);
    if (await page.locator(".bt-tags a").count()) {
      expect(await page.locator(".bt-tags a").first().innerText()).not.toMatch(/^#/);
      const font = await page.locator(".bt-tags a").first().evaluate((el) => getComputedStyle(el).fontFamily);
      expect(font).not.toMatch(/mono/i);
    }
    expect(await noSideScroll(page)).toBe(true);
  });
  test("the together index shows prose cards without file tabs", async ({ page }) => {
    await page.goto("/together/posts/");
    test.skip(!(await page.locator(".card").count()), "no together post published");
    const visibleTabs = await page.locator(".card-tab").evaluateAll((els) => els.filter((e) => getComputedStyle(e).display !== "none").length);
    expect(visibleTabs).toBe(0);
    expect((await page.locator(".card").allInnerTexts()).join("\n")).not.toMatch(/\b[\w-]+\.md\b/);
  });
});

test.describe("H4-12 other modes at 1440", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test("together and developer post paragraphs are justified", async ({ page }) => {
    const bt = togetherPosts()[0];
    // the justified rule is Hebrew only (reading.css :lang(he)); English developer pages stay start-aligned
    const dev = developerWriting().find((d) => d.lang === "he");
    test.skip(!bt && !dev, "nothing published");
    if (bt) {
      await page.goto(itemPath(bt));
      expect(await align(page, ".read-body.bt-prose > p")).toBe("justify");
    }
    if (dev) {
      await page.goto(itemPath(dev));
      expect(await align(page, ".item-body > p")).toBe("justify");
    }
  });
});

test.describe("H4-12 phones justify too", () => {
  test.use({ viewport: { width: 375, height: 800 } });
  // every Hebrew post and article justifies at every width (Yotam, 2026-11-20); the article case is in philosopher-article-type.spec.ts
  test("at 375px body paragraphs of a philosopher post and a together post are justified and nothing scrolls sideways", async ({ page }) => {
    const post = philosopherPosts()[0];
    test.skip(!post, "no philosopher post published");
    await page.goto(itemPath(post!));
    expect(await align(page, ".read-body > p")).toBe("justify");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    const together = togetherPosts()[0];
    if (together) {
      await page.goto(itemPath(together));
      expect(await align(page, ".read-body.bt-prose > p")).toBe("justify");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    }
  });
});

// B5.3: at wide sizes the article cover is capped near 480px, so the first paragraph is in the first screen.
test.describe("B5.3 article cover at 1920x1080", () => {
  test.use({ viewport: { width: 1920, height: 1080 } });
  test("the cover is at most ~480px high and the first body paragraph starts in the first screen", async ({ page }) => {
    test.skip(!piece, "no philosopher article or post published");
    await page.goto(itemPath(piece!));
    const cover = page.locator(".read-image").first();
    test.skip(!(await cover.count()), "the piece has no cover slot");
    expect((await cover.boundingBox())!.height).toBeLessThanOrEqual(481);
    const p = (await page.locator(".read-body > p").first().boundingBox())!;
    expect(p.y).toBeLessThan(1080);
  });
});
