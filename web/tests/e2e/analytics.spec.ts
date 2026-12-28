import { expect, test } from "@playwright/test";

// P6/P7 on the bare server (no env: no NEXT_PUBLIC_GA_ID at build, no database). Nothing from Google may load, no
// consent banner appears, and view counts are "not configured" (so no "0 צפיות" anywhere).
const GOOGLE = /googletagmanager\.com|google-analytics\.com|analytics\.google\.com/;
const PAGES = ["/", "/philosopher/", "/developer/", "/together/", "/privacy/"];

test.describe("analytics off without an id", () => {
  for (const path of PAGES) {
    test(`${path}: no Google request, no banner, no view count`, async ({ page }) => {
      const google: string[] = [];
      page.on("request", (r) => {
        if (GOOGLE.test(r.url())) google.push(r.url());
      });
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      expect(google).toEqual([]);
      await expect(page.locator("[data-consent-banner]")).toHaveCount(0);
      await expect(page.locator(".view-count")).toHaveCount(0);
      expect(await page.evaluate(() => "dataLayer" in window)).toBe(false);
    });
  }

  test("the privacy page says analytics is off and describes the view count", async ({ page }) => {
    await page.goto("/privacy/");
    await expect(page.locator("#views")).toHaveText("ספירת צפיות");
    await expect(page.getByText("כרגע Google Analytics לא מופעל באתר")).toBeVisible();
    await expect(page.getByRole("button", { name: /Google Analytics/ })).toHaveCount(0);
  });

  test("the views API answers not configured", async ({ request }) => {
    const res = await request.get("/api/views/?items=philosopher/x");
    expect(res.status()).toBe(503);
    expect(await res.json()).toEqual({ configured: false });
  });
});
