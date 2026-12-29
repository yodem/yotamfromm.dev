import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs";
import path from "node:path";
import { signInStub } from "./helpers";

// G23: the Strapi-like Content Manager (shell, collection lists, bulk). Runs against the stub server
// (E2E_STUB=1, ADMIN_GITHUB_ID=1001, scratch content folder).
const ADMIN = "1001";
const LISTS = ["/admin/content/", "/admin/content/philosopher-posts/", "/admin/content/together-posts/", "/admin/content/categories/", "/admin/content/cv/"];

test.describe("Content Manager list views", () => {
  test("the sidebar lists the collections; search, filter and sort are links and GET forms", async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await signInStub(ctx.request, ADMIN);
    const page = await ctx.newPage();
    await page.goto("/admin/content/philosopher-posts/");
    const nav = page.getByRole("navigation", { name: "ניהול האתר" });
    // r10b AD1: the item collections sit under their mode; the labels and data collections fold, and open on a click.
    await nav.locator("summary", { hasText: "תוויות ונתונים" }).click();
    for (const name of ["פוסטים של ה-Developer", "פרויקטים", "מאמרים", "פוסטים של יחד", "סדרות", "קטגוריות", "תגיות", "קורות חיים"]) {
      await expect(nav.getByRole("link", { name })).toBeVisible();
    }
    await expect(nav.getByRole("link", { name: "פוסטים של הפילוסוף" })).toHaveAttribute("aria-current", "page");
    // Full width (G9): the work area is not a narrow centred column.
    const table = await page.locator(".cms-table-wrap").boundingBox();
    expect(table!.width).toBeGreaterThan(1440 * 0.7);
    // "/" jumps to search; a filter round-trips through the URL.
    await page.locator("body").press("/");
    await expect(page.getByRole("searchbox", { name: "חיפוש" })).toBeFocused();
    await page.getByLabel("מצב", { exact: true }).first().selectOption("draft");
    await page.getByRole("button", { name: "סינון", exact: true }).click();
    await expect(page).toHaveURL(/status=draft/);
    for (const chip of await page.locator("tbody .cms-chip[data-status]:not([data-status=sample])").all()) {
      await expect(chip).toHaveText("טיוטה");
    }
    // The committed content may hold no draft, and an empty list has no table to sort: sort the unfiltered list.
    await page.goto("/admin/content/philosopher-posts/");
    await page.getByRole("link", { name: "מיון לפי כותרת" }).click();
    await expect(page).toHaveURL(/sort=title/);
    await expect(page.locator("th[aria-sort]")).toHaveCount(1);
    await ctx.close();
  });

  test("bulk publish then trash an entry this test owns", async ({ browser }) => {
    // Its own draft in the stub server's scratch content: shared fixtures (helpers.ts) are never touched.
    const slug = `e2e-cms-bulk-${Date.now().toString(36)}`;
    const title = `בדיקת פעולות מרובות ${slug.slice(-4)}`;
    const dir = path.join(process.cwd(), ".e2e-content");
    const file = path.join(dir, "items", "philosopher", `${slug}.md`);
    const trashed = path.join(dir, "trash", "philosopher", `${slug}.md`);
    fs.writeFileSync(
      file,
      `---\nmode: philosopher\ntype: post\ntitle: ${title}\nsummary: ""\ncategory: kabbalah\ntags: []\nlang: he\nstatus: draft\npublishedAt: "2026-10-24"\n---\nפסקה.\n`,
    );
    try {
      const ctx = await browser.newContext();
      await signInStub(ctx.request, ADMIN);
      const page = await ctx.newPage();
      const list = `/admin/content/philosopher-posts/?q=${encodeURIComponent(title)}`;
      await page.goto(list);
      const box = page.locator(`tbody input[name="id"][value="philosopher/${slug}"]`);
      await box.check();
      await expect(page.getByRole("status").filter({ hasText: "פוסטים שנבחרו: 1" })).toBeVisible();
      await page.getByLabel("פעולה", { exact: true }).selectOption("publish");
      await page.getByRole("button", { name: "ביצוע" }).click();
      await expect(page).toHaveURL(/done=publish/);
      await expect(page.locator("#cms-result")).toContainText("עודכנו: 1");
      expect(fs.readFileSync(file, "utf8")).toContain("status: published");
      await page.locator(`tbody input[name="id"][value="philosopher/${slug}"]`).check();
      await page.getByLabel("פעולה", { exact: true }).selectOption("trash");
      page.once("dialog", (d) => void d.accept());
      await page.getByRole("button", { name: "ביצוע" }).click();
      await expect(page).toHaveURL(/done=trash/);
      expect(fs.existsSync(file)).toBe(false);
      expect(fs.existsSync(trashed)).toBe(true);
      await ctx.close();
    } finally {
      fs.rmSync(file, { force: true });
      fs.rmSync(trashed, { force: true });
    }
  });

  test("no horizontal scroll at 375 and axe finds nothing, in both themes", async ({ browser }) => {
    // Two themes x several list pages of axe: over 30 s when the whole suite shares the machine (r8 e2e re-run).
    test.slow();
    for (const theme of ["light", "dark"] as const) {
      const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, colorScheme: theme });
      await signInStub(ctx.request, ADMIN);
      const page = await ctx.newPage();
      for (const p of LISTS) {
        await page.goto(p);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), `${theme} ${p}`).toBeLessThanOrEqual(375);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), `${theme} ${p}`).toEqual([]);
      }
      await ctx.close();
    }
  });

  test("the bulk and list APIs refuse a signed-out caller and a missing CSRF token", async ({ browser }) => {
    const anon = await browser.newContext();
    expect((await anon.request.post("/api/admin/cms/bulk/", { form: { collection: "cv", action: "publish", id: "x" } })).status()).toBe(401);
    expect((await anon.request.get("/api/admin/cms/list/?collection=cv")).status()).toBe(401);
    await anon.close();
    const ctx = await browser.newContext();
    await signInStub(ctx.request, ADMIN);
    expect((await ctx.request.post("/api/admin/cms/bulk/", { form: { collection: "cv", action: "publish", id: "x" } })).status()).toBe(403);
    await ctx.close();
  });
});
