import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { E2E_PUBLISHED } from "./published";

// r3 R2 (cards) and R6 (the newest three per section) in the browser, on the stub server: it publishes two of
// Yotam's real philosopher pieces (published.ts), and has view counts on (PGlite). Every committed item is a draft,
// so the bare server's homes are empty; the per-section counts against real content (more than three per section)
// are in tests/unit/cards.test.tsx, rendered in the local draft preview.
const POST = E2E_PUBLISHED.find((x) => x.mode === "philosopher" && x.type === "post")!;
const BROWSER_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";

test("the new indexes exist: projects, together posts and series, philosopher series", async ({ request }) => {
  for (const path of ["/developer/projects/", "/together/posts/", "/together/series/", "/philosopher/series/"]) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
});

test("R6: each philosopher home section holds at most three cards and links to its full index", async ({ page }) => {
  await page.goto("/philosopher/");
  const sections = page.locator(".cards-section");
  const n = await sections.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    const s = sections.nth(i);
    expect(await s.locator(".card").count()).toBeLessThanOrEqual(3);
    await expect(s.locator(".cards-more")).toHaveCount(1);
    await expect(s.locator(".cards-more")).toHaveText(/^לכל ה/);
  }
  // the masthead's piece is not repeated in the sections
  const lead = await page.locator(".scene-lead a.scene-cta").getAttribute("href");
  await expect(page.locator(`.cards-section .card a[href="${lead}"]`)).toHaveCount(0);
});

test("R2: a blog card shows its cover, type, date and the views once counted", async ({ page, playwright, baseURL }) => {
  // record one view of the post (as a browser would), then the card in the list shows "N צפיות"
  const ctx = await playwright.request.newContext({ baseURL, extraHTTPHeaders: { "x-forwarded-for": "198.51.100.7" } });
  await ctx.post("/api/views/", { headers: { "content-type": "application/json", origin: baseURL!, "user-agent": `${BROWSER_UA} cards` }, data: { mode: POST.mode, slug: POST.slug } });
  await ctx.dispose();
  await page.goto("/philosopher/blog/");
  const card = page.locator(`.ph-blog-posts .card:has(a[href="/philosopher/posts/${POST.slug}/"])`);
  await expect(card).toHaveCount(1);
  await expect(card).toHaveAttribute("data-look", "philosopher");
  await expect(card.locator(".card-cover figure[data-slot='image']")).toHaveCount(1);
  await expect(card.locator(".card-type")).toHaveText("פוסט") // G31: the post type is פוסט;
  await expect(card.locator("time")).toHaveCount(1);
  await expect(card.locator(".view-count")).toHaveText(/^(צפייה אחת|[\d,]+ צפיות)$/); // views exist and read as Hebrew
  // r4 H4-10 (overrides R2's square cards): the philosopher card is rounded like every card, --r-card
  expect(await card.evaluate((e) => getComputedStyle(e).borderRadius)).toBe("22px");
  // the whole card is the one link: a click on its cover opens the post
  await card.scrollIntoViewIfNeeded();
  const box = await card.boundingBox();
  await page.mouse.click(box!.x + box!.width / 2, box!.y + 10);
  await expect(page).toHaveURL(new RegExp(`/philosopher/posts/${POST.slug}/$`));
});

for (const theme of ["light", "dark"] as const) {
  for (const path of ["/philosopher/", "/philosopher/blog/", "/philosopher/articles/"]) {
    test(`cards: axe 0 serious and no sideways scroll at 375 on ${path} (${theme})`, async ({ browser, baseURL }) => {
      const ctx = await browser.newContext({ baseURL, viewport: { width: 375, height: 812 } });
      await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
      const page = await ctx.newPage();
      await page.goto(path);
      await expect(page.locator(".card").first()).toBeVisible();
      const results = await new AxeBuilder({ page }).analyze();
      const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes[0]?.target.join(" ")}`);
      expect(bad).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await ctx.close();
    });
  }
}
