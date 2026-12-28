// r10 S4 (F304): the developer series page and the series row on the blog index. Cards in series.order, numbers only,
// no drafts. The expected list is read from the content itself, so the test names no slug.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { getPublished } from "../../src/lib/items";

const posts = getPublished({ mode: "developer" }).filter((i) => i.series);
const slugs = [...new Set(posts.map((i) => i.series!.slug))];

test.describe("developer series", () => {
  test("there is at least one series in the data", () => expect(slugs.length).toBeGreaterThan(0));

  for (const slug of slugs) {
    const parts = posts.filter((i) => i.series!.slug === slug).sort((a, b) => a.series!.order - b.series!.order || a.slug.localeCompare(b.slug));

    test(`/developer/series/${slug}/ lists the published posts in order, numbers only`, async ({ page }) => {
      const res = await page.goto(`/developer/series/${slug}/`);
      expect(res?.status()).toBe(200);
      const cards = page.locator("ol.card-grid > li");
      await expect(cards).toHaveCount(parts.length);
      const hrefs = await cards.locator("a[href^='/developer/blog/']").evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute("href")))]);
      expect(hrefs).toEqual(parts.map((p) => `/developer/blog/${p.slug}/`));
      expect(await cards.locator(".dev-part").allInnerTexts()).toEqual(parts.map((p) => String(p.series!.order)));
      // a number only: no "n of m", no "חלק"
      await expect(page.locator(".dev-part").first()).toHaveText(/^\d+$/);
      // a draft never appears: every linked post is published
      const published = new Set(getPublished({ mode: "developer" }).map((i) => `/developer/blog/${i.slug}/`));
      for (const h of hrefs) expect(published.has(h!), h!).toBe(true);
    });

    for (const theme of ["light", "dark"]) {
      test(`/developer/series/${slug}/ axe 0 (${theme})`, async ({ page }) => {
        await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
        await page.goto(`/developer/series/${slug}/`);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        const r = await new AxeBuilder({ page }).analyze();
        expect(r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => v.id)).toEqual([]);
      });
    }

    test(`the blog index shows ${slug}: name, count, link`, async ({ page }) => {
      await page.goto("/developer/blog/");
      const row = page.locator(".dev-series-row", { has: page.locator(`a[href="/developer/series/${slug}/"]`) });
      await expect(row).toBeVisible();
      await expect(row.locator(".dev-series-name")).toHaveText("Comparisons and trials");
      await expect(row.locator(".dev-series-count")).toContainText(String(parts.length));
      await row.locator(".dev-series-go").click();
      await expect(page).toHaveURL(new RegExp(`/developer/series/${slug}/$`));
    });
  }

  test("an unknown series is a 404", async ({ page }) => {
    expect((await page.goto("/developer/series/no-such-series/"))?.status()).toBe(404);
  });
});
