import { expect, test, type Page } from "@playwright/test";
import { E2E_PUBLISHED } from "./published";

// Step 6: a philosopher ARTICLE reads like a tidy printed essay (typography only). Runs on the stub server, which
// publishes the E2E article and post (published.ts). Posts keep what main renders.
const ARTICLE = `/philosopher/articles/${E2E_PUBLISHED.find((x) => x.mode === "philosopher" && x.type === "article")!.slug}/`;
const POST = `/philosopher/posts/${E2E_PUBLISHED.find((x) => x.mode === "philosopher" && x.type === "post")!.slug}/`;

const css = (page: Page, sel: string, prop: string) =>
  page.locator(sel).first().evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);

test.describe("article typography at 1280", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("body paragraphs justify; chapters have a hairline and display face; quotes have an inline-start rule", async ({ page }) => {
    await page.goto(ARTICLE);
    expect(await css(page, ".read-article .read-body > p", "text-align")).toBe("justify");
    expect(await css(page, ".read-article .read-body h2", "text-align")).not.toBe("justify");
    expect(parseFloat(await css(page, ".read-article .read-body h2", "border-bottom-width"))).toBeGreaterThan(0);
    const widthPx = (await page.locator(".read-article .read-body").first().boundingBox())!.width;
    expect(widthPx, "the article measure is narrower than the 52rem column").toBeLessThanOrEqual(37 * 16);
    if (await page.locator(".read-article .read-body blockquote").count()) {
      expect(parseFloat(await css(page, ".read-article .read-body blockquote", "border-inline-start-width"))).toBeGreaterThan(0);
      expect(parseFloat(await css(page, ".read-article .read-body blockquote", "margin-inline-start"))).toBeGreaterThan(0);
    }
  });

  test("the contents are open and expanded", async ({ page }) => {
    await page.goto(ARTICLE);
    const d = page.locator(".ph-chapters details");
    await expect(d).toHaveCount(1);
    await expect.poll(() => d.evaluate((el) => (el as HTMLDetailsElement).open)).toBe(true);
    await expect(page.locator(".ph-chapters .ph-chapter > a").first()).toBeVisible();
  });

  test("a philosopher post keeps its own rendering: no fold, not restyled", async ({ page }) => {
    await page.goto(POST);
    await expect(page.locator(".read-post .read-body").first()).toBeVisible();
    await expect(page.locator(".read-post .ph-chapters details")).toHaveCount(0);
    // main rendered the post's paragraphs as justify (reading.css H4-12) at this width; the article rules must not leak
    expect(await css(page, ".read-post .read-body > p", "text-align")).toBe("justify");
    // main's line height is --lh-long (1.6; 1.65 in dark): the article's extra 0.1 does not apply to a post
    const lh = await page.locator(".read-post .read-body").first().evaluate((el) => parseFloat(getComputedStyle(el).lineHeight) / parseFloat(getComputedStyle(el).fontSize));
    expect(lh).toBeLessThan(1.69);
    if (await page.locator(".read-post .read-body h2").count()) expect(await css(page, ".read-post .read-body h2", "border-bottom-width")).toBe("0px");
  });
});

test.describe("the contents fold follows the width", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("narrowing folds it again; a reader's own opening survives a resize", async ({ page }) => {
    await page.goto(ARTICLE);
    const d = page.locator(".ph-chapters details");
    const open = () => d.evaluate((el) => (el as HTMLDetailsElement).open);
    await expect.poll(open).toBe(true);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(open).toBe(false);
    await page.locator(".ph-chapters summary").click();
    await expect.poll(open).toBe(true);
    await page.setViewportSize({ width: 500, height: 844 });
    await page.waitForTimeout(200);
    expect(await open()).toBe(true);
  });
});

test.describe("article typography at 390", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the contents are folded into one line and the first chapter is near the top", async ({ page }) => {
    await page.goto(ARTICLE);
    const d = page.locator(".ph-chapters details");
    await expect(d).toHaveCount(1);
    expect(await d.evaluate((el) => (el as HTMLDetailsElement).open)).toBe(false);
    const summary = page.locator(".ph-chapters summary");
    await expect(summary).toContainText("פרקים");
    expect((await summary.boundingBox())!.height, "one line").toBeLessThan(64);
    // The agent-panel step has not landed here, so measure from the contents block's bottom: the first body chapter
    // starts within 1.5 viewport heights of the top of the page.
    const top = await page.locator(".read-body h2").first().evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
    expect(top).toBeLessThan(844 * 1.5);
    // it opens natively, and the chapter links are reachable
    await summary.click();
    await expect.poll(() => d.evaluate((el) => (el as HTMLDetailsElement).open)).toBe(true);
    await expect(page.locator(".ph-chapters .ph-chapter > a").first()).toBeVisible();
  });

  test("paragraphs justify on a phone too; nothing scrolls sideways", async ({ page }) => {
    await page.goto(ARTICLE);
    expect(await css(page, ".read-article .read-body > p", "text-align")).toBe("justify");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});
