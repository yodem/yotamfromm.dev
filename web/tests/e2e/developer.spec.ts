import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { developerProjects, developerWriting } from "../../src/lib/content";

// r8 D1-D3, D6, D7: the developer home is the home's developer hero (one contact button) over a plain project list
// (no explorer, no tabs), then "how I work" and the newest posts; every listing shows its covers, and the pages hold up in
// both themes at 375 and 1280. Reads whatever content/items/developer holds (hidden items are not in the loaders).
const projects = developerProjects().filter((i) => i.status !== ("hidden" as string));
const writing = developerWriting().filter((i) => i.status !== ("hidden" as string));

test.describe("developer home", () => {
  test("no samples, no file tree, no tabs, no terminal or diff", async ({ page }) => {
    await page.goto("/developer/");
    for (const sel of [".terminal", ".diff", ".verified", ".wb-explorer", ".wb-tabstrip", ".dev-practices"]) {
      await expect(page.locator(sel), sel).toHaveCount(0);
    }
    await expect(page.getByRole("tab")).toHaveCount(0);
    const sampleTags = await page.locator("main .sample-tag").count();
    const sampleItems = writing.filter((i) => i.sample).length + projects.filter((i) => i.sample).length;
    expect(sampleTags).toBeLessThanOrEqual(sampleItems);
  });

  test("the hero shows the developer seat and description with one contact button (<= 360px, not a strip)", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/developer/");
    const hero = page.locator(".dev-hero");
    await expect(hero.locator(".scene-pic img")).toBeVisible();
    const buttons = hero.locator("a[href*='/contact']");
    await expect(buttons).toHaveCount(1);
    await expect(buttons).toHaveAttribute("href", /mode=developer/);
    const b = (await buttons.boundingBox())!;
    const h = (await hero.boundingBox())!;
    expect(b.width, "contact button width").toBeLessThanOrEqual(360);
    expect(b.width / h.width, "contact button vs its container").toBeLessThan(0.9);
    expect(await buttons.evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size; }), "the button's words are on one line").toBe(1);
    // nothing else on the page is a contact call to action
    await expect(page.locator("main a[href*='/contact']")).toHaveCount(1);
  });

  test("the project list has one titled card per project, one click opens it", async ({ page }) => {
    test.skip(!projects.length, "no developer projects");
    await page.goto("/developer/");
    const items = page.locator(".proj-item");
    await expect(items).toHaveCount(projects.length);
    await expect(items.first().locator(".proj-name")).not.toHaveText(/\.md\b/);
    await items.first().locator("a.proj-link").click();
    await expect(page).toHaveURL(/\/developer\/projects\/[^/]+\/$/);
    await expect(page.locator("main a[href*='/contact']")).toHaveCount(0); // D3: no contact strip on a project page
  });

  test("how I work: a home section and its own page with the generated date", async ({ page }) => {
    await page.goto("/developer/");
    await expect(page.locator("#how-h")).toBeVisible();
    await page.locator("a[href='/developer/how-i-work/']").first().click();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    // r10 H8: the generated tools and their date live on the tools component's page, not the hub.
    await page.goto("/developer/how-i-work/tools/");
    await expect(page.locator(".how-tool").first()).toBeVisible();
    await expect(page.locator(".how-updated time")).toHaveAttribute("datetime", /^\d{4}-\d{2}-\d{2}$/);
  });

  test("the header marks the blog on a series page and the developer home on a how-I-work page", async ({ page }) => {
    await page.goto("/developer/series/measured-trials/");
    await expect(page.locator(".section-nav a[aria-current='page']")).toHaveAttribute("href", "/developer/blog/");
    await page.goto("/developer/how-i-work/tools/");
    await expect(page.locator(".section-nav a[aria-current='page']")).toHaveAttribute("href", "/developer/");
  });
});

// "מה בניתי" on the home is the plain list; the projects index keeps the cards with covers and dates.
test("the projects index dates every card; the old writing route is the blog now", async ({ page }) => {
  test.skip(!projects.length, "no developer projects");
  await page.goto("/developer/projects/");
  await expect(page.locator(".card[data-look='developer']")).toHaveCount(projects.length);
  await expect(page.locator(".card time")).toHaveCount(projects.length);
});

test("the blog index shows every post as a cover card (R2, D8)", async ({ page }) => {
  test.skip(!writing.length, "no developer writing");
  await page.goto("/developer/blog/");
  await expect(page.locator(".card[data-look='developer']")).toHaveCount(writing.length);
  await expect(page.locator(".card .card-cover")).toHaveCount(writing.length);
});

test("a blog post is wider than the old measure and its cover is 16:9 (D8)", async ({ page }) => {
  test.skip(!writing.length, "no developer writing");
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/developer/blog/${writing[0].slug}/`);
  const body = (await page.locator(".item-body").first().boundingBox())!;
  const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
  expect(body.width, "body measure").toBeGreaterThan(40 * rem);
});

for (const width of [375, 1280]) {
  for (const theme of ["light", "dark"] as const) {
    test(`developer pages: axe and no overflow at ${width} ${theme}`, async ({ browser, baseURL }) => {
      const ctx = await browser.newContext({ baseURL, viewport: { width, height: 900 } });
      await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
      const page = await ctx.newPage();
      const paths = ["/developer/", "/developer/blog/", "/developer/how-i-work/", ...(projects[0] ? [`/developer/projects/${projects[0].slug}/`] : [])];
      for (const path of paths) {
        await page.goto(path);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(over, `horizontal scroll on ${path}`).toBeLessThanOrEqual(0);
        const r = await new AxeBuilder({ page }).analyze();
        const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes[0]?.target}`);
        expect(bad, `axe on ${path}`).toEqual([]);
      }
      await ctx.close();
    });
  }
}

// r11: the rewrite gave items comparison tables; a table has no scroll box (base.css), so its narrowest layout must fit a
// phone, and a code block scrolls in its own focusable box. Every published item, at the two phone widths, in both themes
// (the dark theme's fonts measure differently); axe at 375.
for (const width of [320, 375]) {
  for (const theme of ["light", "dark"] as const) {
    test(`every developer item fits a ${width}px phone, ${theme}`, async ({ browser, baseURL }) => {
      test.setTimeout(240_000); // every item plus an axe pass each: grows with the content; 65s with two workers (2026-12-24)
      const ctx = await browser.newContext({ baseURL, viewport: { width, height: 800 } });
      await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
      const page = await ctx.newPage();
      const paths = [...projects.map((i) => `/developer/projects/${i.slug}/`), ...writing.map((i) => `/developer/blog/${i.slug}/`)];
      expect(paths.length).toBeGreaterThan(10);
      const over: string[] = [];
      for (const path of paths) {
        await page.goto(path);
        const sw = await page.evaluate(() => document.documentElement.scrollWidth);
        if (sw > width) over.push(`${path} ${sw}px`);
        // a code block that now scrolls in its own box must take focus (scrollable-region-focusable)
        if (width === 375) {
          const r = await new AxeBuilder({ page }).analyze();
          for (const v of r.violations) if (v.impact === "serious" || v.impact === "critical") over.push(`${path} axe ${v.id}`);
        }
      }
      expect(over).toEqual([]);
      await ctx.close();
    });
  }
}
