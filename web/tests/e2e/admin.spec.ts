import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { ARTICLE_SLUG, alertOf, signInStub } from "./helpers";

// Runs against the stub server: E2E_STUB=1, ADMIN_GITHUB_ID=1001, scratch content folder.
// v3 policy: signed out → pages redirect to sign-in, APIs 401; signed in as anyone else → 403 (APIs) and a
// Hebrew "אין הרשאה" view with a real HTTP 403 (pages: forbidden() with experimental.authInterrupts).
const ADMIN = "1001";
const OTHER = "2002";
const PAGES = [
  "/admin/",
  "/admin/content/",
  "/admin/content/item/?mode=philosopher",
  "/admin/content/articles/",
  "/admin/comments/",
  "/admin/newsletter/",
  "/admin/topics/",
  "/admin/runs/",
  "/admin/analytics/",
  "/admin/nope/",
];
const APIS: [string, string][] = [
  ["DELETE", "/api/admin/comments/1/"],
  ["GET", "/api/admin/comments/1/"],
  ["POST", "/api/admin/items/"],
  ["POST", "/api/admin/newsletter/"],
  ["GET", "/api/admin/topics/"],
  ["POST", "/api/admin/topics/"],
  ["PATCH", "/api/admin/topics/x/"],
  ["GET", "/api/admin/analytics/summary/"],
  ["POST", "/api/pipeline/admin/"],
  ["GET", "/api/admin/does-not-exist/"],
];

test.describe("admin allowlist", () => {
  test("a signed-out visitor is redirected to sign-in from every admin page", async ({ request }) => {
    for (const p of PAGES) {
      const res = await request.get(p, { maxRedirects: 0 });
      expect([303, 307, 308], p).toContain(res.status());
      expect(res.headers()["location"], p).toContain("/api/auth/signin/?callbackUrl=%2Fadmin%2F");
    }
  });

  test("a signed-out visitor gets 401 from every admin API route", async ({ request }) => {
    for (const [method, p] of APIS) {
      const res = await request.fetch(p, { method, data: method === "GET" ? undefined : {} });
      expect(res.status(), `${method} ${p}`).toBe(401);
    }
  });

  test("a stub user who is not the admin gets 403 from every admin API and the Hebrew 403 view on every page", async ({ browser }) => {
    const ctx = await browser.newContext();
    await signInStub(ctx.request, OTHER);
    for (const [method, p] of APIS) {
      const res = await ctx.request.fetch(p, { method, data: method === "GET" ? undefined : {} });
      expect(res.status(), `${method} ${p}`).toBe(403);
      expect(await res.json()).toEqual({ error: "forbidden" });
    }
    const page = await ctx.newPage();
    for (const p of PAGES) {
      const res = await page.goto(p);
      expect(res?.status(), p).toBe(403);
      await expect(page.getByRole("heading", { name: "הדלת הזאת סגורה לחשבון הזה" }), p).toBeVisible();
      expect(await page.content(), p).not.toMatch(/data-admin-nav|לוח בקרה/);
    }
    await ctx.close();
  });

  test("the admin sees every section, Hebrew and rtl, noindex and not cached", async ({ browser }) => {
    const ctx = await browser.newContext();
    await signInStub(ctx.request, ADMIN);
    const res = await ctx.request.get("/admin/");
    expect(res.status()).toBe(200);
    expect(res.headers()["cache-control"]).toContain("no-store");
    expect(res.headers()["x-robots-tag"]).toContain("noindex");
    const page = await ctx.newPage();
    await page.goto("/admin/");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("html")).toHaveAttribute("lang", "he");
    await expect(page.getByRole("heading", { name: "לוח בקרה" })).toBeVisible();
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
    for (const [p, h] of [
      ["/admin/comments/", "תגובות"],
      ["/admin/content/", "תוכן"],
      ["/admin/newsletter/", "ניוזלטר"],
      ["/admin/topics/", "נושאים"],
      ["/admin/runs/", "הרצות"],
      ["/admin/analytics/", "אנליטיקה"],
    ]) {
      await page.goto(p);
      await expect(page.getByRole("heading", { level: 1, name: h })).toBeVisible();
    }
    expect((await ctx.request.get("/admin/nope/")).status()).toBe(404);
    await ctx.close();
  });

  test("admin pages are not in the sitemap, and /admin is disallowed in robots.txt", async ({ request }) => {
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).not.toContain("/admin");
    expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /admin");
  });

  test("a state-changing admin call without the CSRF token is refused", async ({ browser }) => {
    const ctx = await browser.newContext();
    await signInStub(ctx.request, ADMIN);
    const res = await ctx.request.delete("/api/admin/comments/1/", { data: { reason: "x" } });
    expect(res.status()).toBe(403);
    await ctx.close();
  });
});

test.describe("admin layout", () => {
  test("no horizontal scroll at 375 on any admin page (regression: the content table widened the page)", async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } });
    await signInStub(ctx.request, ADMIN);
    const page = await ctx.newPage();
    for (const p of ["/admin/", "/admin/content/", `/admin/content/item/?mode=philosopher&slug=${ARTICLE_SLUG}`, "/admin/comments/", "/admin/newsletter/"]) {
      await page.goto(p);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), p).toBeLessThanOrEqual(375);
    }
    await ctx.close();
  });
});

test.describe("admin accessibility", () => {
  test("axe finds nothing on the admin forms and lists", async ({ browser }) => {
    // five full-page axe sweeps; the r10 dashboard made the admin pages heavier, and under full-suite load 30 s is short
    test.slow();
    const ctx = await browser.newContext();
    await signInStub(ctx.request, ADMIN);
    const page = await ctx.newPage();
    for (const p of ["/admin/", "/admin/content/", "/admin/content/item/?mode=together", "/admin/comments/", "/admin/newsletter/"]) {
      await page.goto(p);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), p).toEqual([]);
    }
    await ctx.close();
  });
});

test.describe("v3 content editor (local mode)", () => {
  test("a new Hebrew draft saved through /admin/content/item lands in items/<mode>/ as a draft", async ({ browser }) => {
    const ctx = await browser.newContext();
    await signInStub(ctx.request, ADMIN);
    const page = await ctx.newPage();
    await page.goto("/admin/content/item/?mode=philosopher");
    await page.getByLabel("מזהה (בכתובת)").fill("e2e-al-hazman");
    await page.getByLabel("כותרת").fill("על הזמן");
    await page.getByLabel("קטגוריה").fill("מחשבת ישראל");
    await page.getByLabel("גוף הטקסט (Markdown)").fill("פסקה ראשונה.");
    await page.getByRole("button", { name: "שמירה" }).click();
    await expect(page).toHaveURL(/slug=e2e-al-hazman&saved=1/);
    await expect(page.getByRole("status").filter({ hasText: "נשמר" })).toBeVisible();
    await expect(page.getByLabel("מצב")).toHaveValue("draft");
    const raw = fs.readFileSync(path.join(process.cwd(), ".e2e-content", "items", "philosopher", "e2e-al-hazman.md"), "utf8");
    expect(raw).toContain("status: draft");
    expect(raw).toContain("על הזמן");
    await page.goto("/admin/content/");
    await expect(page.getByRole("link", { name: "על הזמן" })).toBeVisible();
    await ctx.close();
  });
});

test.describe("v3 content editor: refusals (ported from the retired v1 editor)", () => {
  test("editing an existing item round-trips Hebrew text and the preview is rtl; creating its slug again is refused", async ({ browser }) => {
    const ctx = await browser.newContext();
    await signInStub(ctx.request, ADMIN);
    const page = await ctx.newPage();
    await page.goto("/admin/content/item/?mode=together");
    await page.getByLabel("מזהה (בכתובת)").fill("e2e-shalom-olam");
    await page.getByLabel("כותרת").fill("שלום עולם");
    await page.getByLabel("קטגוריה").fill("בדיקה");
    await page.getByLabel("גוף הטקסט (Markdown)").fill("שלום עולם\n\nזה פוסט בעברית.");
    await page.getByRole("button", { name: "שמירה" }).click();
    await expect(page).toHaveURL(/slug=e2e-shalom-olam&saved=1/);
    await expect(page.getByLabel("כותרת")).toHaveValue("שלום עולם");
    await expect(page.getByLabel("גוף הטקסט (Markdown)")).toHaveValue(/^שלום עולם\n\nזה פוסט בעברית\.\n?$/);
    const preview = page.getByTestId("preview");
    await expect(preview).toHaveAttribute("dir", "rtl");
    await expect(preview).toHaveAttribute("lang", "he");
    await expect(preview).toContainText("זה פוסט בעברית");
    const raw = fs.readFileSync(path.join(process.cwd(), ".e2e-content", "items", "together", "e2e-shalom-olam.md"), "utf8");
    expect(raw).toMatch(/^---\n/);
    expect(raw).toContain("lang: he");
    // the real content folder is untouched
    expect(fs.existsSync(path.join(process.cwd(), "content", "items", "together", "e2e-shalom-olam.md"))).toBe(false);
    // the same slug again: refused, nothing overwritten
    await page.goto("/admin/content/item/?mode=together");
    await page.getByLabel("מזהה (בכתובת)").fill("e2e-shalom-olam");
    await page.getByLabel("כותרת").fill("again");
    await page.getByLabel("קטגוריה").fill("בדיקה");
    await page.getByRole("button", { name: "שמירה" }).click();
    await expect(alertOf(page)).toContainText("כבר יש פריט עם המזהה הזה");
    expect(fs.readFileSync(path.join(process.cwd(), ".e2e-content", "items", "together", "e2e-shalom-olam.md"), "utf8")).toContain("שלום עולם");
    await ctx.close();
  });

  test("a form post without the CSRF token, or with a path-escaping slug, changes nothing", async ({ browser }) => {
    const ctx = await browser.newContext();
    await signInStub(ctx.request, ADMIN);
    const noToken = await ctx.request.post("/api/admin/items/", {
      multipart: { intent: "create", mode: "philosopher", slug: "evil", type: "post", title: "x", category: "x", status: "published", publishedAt: "2026-01-01", body: "x" },
    });
    expect(noToken.status()).toBe(403);
    expect(fs.existsSync(path.join(process.cwd(), ".e2e-content", "items", "philosopher", "evil.md"))).toBe(false);
    const page = await ctx.newPage();
    await page.goto("/admin/content/item/?mode=philosopher");
    await page.getByLabel("כותרת").fill("x");
    await page.getByLabel("קטגוריה").fill("x");
    await page.getByLabel("מזהה (בכתובת)").evaluate((el: HTMLInputElement) => el.removeAttribute("pattern"));
    await page.getByLabel("מזהה (בכתובת)").fill("../../escape");
    await page.getByRole("button", { name: "שמירה" }).click();
    await expect(alertOf(page)).toContainText("חלק מהשדות אינם תקינים");
    for (const f of ["escape.md", "items/escape.md", "../escape.md"]) expect(fs.existsSync(path.join(process.cwd(), ".e2e-content", f)), f).toBe(false);
    await ctx.close();
  });
});

test.describe("admin API method probing", () => {
  test("OPTIONS, HEAD and PUT on an admin route answer 403 to a non-admin, with no Allow header", async ({ browser }) => {
    const ctx = await browser.newContext();
    await signInStub(ctx.request, OTHER);
    for (const method of ["OPTIONS", "HEAD", "PUT"]) {
      const res = await ctx.request.fetch("/api/admin/comments/1/", { method });
      expect(res.status(), method).toBe(403);
      expect(res.headers()["allow"], method).toBeUndefined();
    }
    await ctx.close();
  });
});
