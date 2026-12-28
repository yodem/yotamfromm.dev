import { expect, test } from "@playwright/test";
import { getPublished } from "../../src/lib/items";
import { itemPath } from "../../src/lib/routes";
import { watchConsole } from "./helpers";

// Runs against the bare server: no env, no stub. Nothing may answer 5xx; APIs say 503 JSON {configured:false}.
test.describe("unconfigured", () => {
  // The Hebrew notice: "הכניסה לניהול עוד לא הוגדרה בשרת הזה" (components/admin/NotConfigured).
  const NOT_CONFIGURED = /לא הוגדרה/;
  for (const path of [
    "/admin/",
    "/admin/content/",
    "/admin/content/item/?mode=philosopher",
    "/admin/content/articles/",
    "/admin/comments/",
    "/admin/newsletter/",
    "/admin/topics/",
    "/admin/runs/",
    "/admin/analytics/",
  ]) {
    test(`${path} says not configured, status < 500`, async ({ request, page }) => {
      const res = await request.get(path);
      expect(res.status()).toBeLessThan(500);
      expect(await res.text()).toMatch(NOT_CONFIGURED);
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("lang", "he");
      await expect(page.getByText(NOT_CONFIGURED).first()).toBeVisible();
      await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
    });
  }

  test("/admin without the trailing slash redirects, never errors", async ({ request }) => {
    const res = await request.get("/admin");
    expect(res.status()).toBeLessThan(500);
  });

  for (const [method, path] of [
    ["GET", "/api/auth/session/"],
    ["GET", "/api/auth/session"],
    ["GET", "/api/auth/csrf/"],
    ["GET", "/api/auth/signin/"],
    ["GET", "/api/comments/?mode=philosopher&slug=x"],
    ["GET", "/api/comments?mode=philosopher&slug=x"],
    ["POST", "/api/comments/"],
    ["DELETE", "/api/comments/1/"],
    ["DELETE", "/api/admin/comments/1/"],
    ["POST", "/api/admin/items/"],
    ["POST", "/api/admin/cms/bulk/"],
    ["GET", "/api/admin/cms/list/"],
    ["POST", "/api/admin/newsletter/"],
    ["GET", "/api/admin/topics/"],
    ["POST", "/api/admin/topics/"],
    ["PATCH", "/api/admin/topics/x/"],
    ["GET", "/api/admin/analytics/summary/"],
    ["POST", "/api/pipeline/admin/"],
    ["POST", "/api/newsletter/subscribe/"],
    ["POST", "/api/contact/"],
  ] as const) {
    test(`${method} ${path} answers 503 JSON {configured:false}, or a redirect to it`, async ({ request }) => {
      const res = await request.fetch(path, { method, data: method === "POST" ? {} : undefined });
      expect(res.status(), `${method} ${path}`).toBe(503);
      expect(res.headers()["content-type"]).toContain("json");
      expect(await res.json()).toEqual({ configured: false });
    });
  }

  // Round 2: the bare server serves the committed content, where every post and article is a draft; the test runs on
  // the first published commentable item once there is one (the stub server covers comments on its fixture post).
  // r8 D8: developer posts exist now (/developer/blog) and have no comments slot, so the pick is a together or philosopher item.
  const commentable = getPublished().find((i) => (i.type === "post" || i.type === "article") && i.mode !== "developer" && i.comments);
  test("a published post page is 200 and shows the comments slot, with no console errors", async ({ page, request }) => {
    test.skip(!commentable, "no published post or article in the committed content yet");
    const url = itemPath(commentable!);
    expect((await request.get(url)).status()).toBe(200);
    const errors = watchConsole(page);
    await page.goto(url);
    await expect(page.locator('[data-slot="comments"]')).toBeVisible();
    // The proxy sends no x-comments header here, so the slot says comments are unavailable without calling the API.
    await expect(page.locator('[data-slot="comments"]')).toContainText("התגובות לא זמינות כרגע");
    expect(errors).toEqual([]);
  });

  test("the contact form says it is not switched on and points to the email", async ({ page }) => {
    await page.goto("/contact/");
    await page.getByLabel("השם שלכם").fill("Test Person");
    await page.getByLabel("האימייל שלכם").fill("test@example.com");
    await page.getByLabel("ההודעה").fill("שלום, מילים ספורות.");
    await page.getByRole("button", { name: "שליחה" }).click();
    await expect(page.getByText("טופס יצירת הקשר עוד לא פעיל.")).toBeVisible();
    await expect(page.getByRole("link", { name: /@gmail\.com$/ }).first()).toBeVisible();
  });
});
