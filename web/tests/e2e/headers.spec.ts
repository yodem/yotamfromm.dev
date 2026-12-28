import { expect, test } from "@playwright/test";
import { watchConsole } from "./helpers";

test.describe("security headers", () => {
  for (const path of ["/", "/philosopher/", "/developer/cv/"]) {
    test(`${path} carries the five headers`, async ({ request }) => {
      const h = (await request.get(path)).headers();
      const csp = h["content-security-policy-report-only"];
      expect(csp).toContain("default-src 'self'");
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).toMatch(/script-src 'self' 'sha256-[A-Za-z0-9+/=]+'/);
      expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
      expect(h["strict-transport-security"]).toMatch(/max-age=\d{7,}/);
      expect(h["x-frame-options"]).toBe("DENY");
      expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
      expect(h["permissions-policy"]).toMatch(/camera=\(\)/);
      expect(h["permissions-policy"]).toMatch(/microphone=\(\)/);
      expect(h["permissions-policy"]).toMatch(/geolocation=\(\)/);
    });
  }

  test("the inline theme script still runs under the policy, and / loads with no console errors", async ({ page }) => {
    const errors = watchConsole(page);
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", /^(light|dark)$/);
    expect(errors).toEqual([]);
  });

  test("API and admin responses are not cached; admin is noindex", async ({ request }) => {
    const api = await request.get("/api/comments/?post=x");
    expect(api.headers()["cache-control"]).toContain("no-store");
    const admin = await request.get("/admin/");
    expect(admin.headers()["cache-control"]).toContain("no-store");
    expect(admin.headers()["x-robots-tag"]).toContain("noindex");
  });
});
