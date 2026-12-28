import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { signInStub } from "./helpers";

// CMS entry editor and Media Library (G23 part 2), on the stub server (E2E_STUB=1, scratch content in .e2e-content,
// covers and uploads in .e2e-media). Runs in the "stub" project.
const ADMIN = "1001";
const SLUG = `cms-e2e-${Date.now().toString(36)}`;
const file = path.join(process.cwd(), ".e2e-content", "items", "together", `${SLUG}.md`);

test.describe.configure({ mode: "serial" });
test.afterAll(() => fs.rmSync(file, { force: true }));

test("create an entry from a template: validation on blur, slug from the title, save as draft, then publish", async ({ browser }) => {
  const ctx = await browser.newContext();
  await signInStub(ctx.request, ADMIN);
  const page = await ctx.newPage();
  await page.goto("/admin/content/together-posts/new/");
  // several types → the template chooser
  await page.locator(".cms-templates").getByRole("link", { name: /^פוסט חדש/ }).click();
  await expect(page).toHaveURL(/\/admin\/content\/together-posts\/new\/\?type=post/);

  const title = page.getByLabel("כותרת", { exact: true });
  await title.focus();
  await title.blur();
  await expect(page.getByText("חסרה כותרת.")).toBeVisible();
  await title.fill("Codex reviews e2e");
  await expect(page.getByLabel("מזהה בכתובת")).toHaveValue("codex-reviews-e2e");
  await page.getByLabel("מזהה בכתובת").fill(SLUG);
  await page.getByLabel("קטגוריה", { exact: true }).fill("ai-ethics");
  await page.getByLabel("תגיות", { exact: true }).fill("MCP,");
  await expect(page.getByRole("button", { name: "הסרת התגית MCP" })).toBeVisible();
  await expect(page.getByText("יש שינויים שלא נשמרו")).toBeVisible();
  // the live preview renders the template's chapters
  await expect(page.getByTestId("cms-preview").locator("h2", { hasText: "[פרק ראשון]" })).toBeVisible();

  await page.getByRole("button", { name: "שמירה", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/admin/content/together-posts/${SLUG}/`));
  await expect(page.getByText("נשמר. הפוסט טיוטה ואינו מופיע באתר.")).toBeVisible(); // G31: the word is פוסט, not רשומה
  expect(fs.readFileSync(file, "utf8")).toContain("status: draft");

  await page.getByRole("button", { name: "פרסום", exact: true }).click();
  await expect(page.getByText("נשמר. הפוסט מפורסם ויופיע באתר.")).toBeVisible(); // G31
  expect(fs.readFileSync(file, "utf8")).toContain("status: published");
  await expect(page.getByRole("switch", { name: "מפורסם באתר" })).toHaveAttribute("aria-checked", "true");
  await ctx.close();
});

test("the editor and the Media Library are axe-clean and fit 375px", async ({ browser }) => {
  test.slow(); // eight page loads, each with an axe run: over 30s when the whole suite shares the machine
  const ctx = await browser.newContext();
  await signInStub(ctx.request, ADMIN);
  const page = await ctx.newPage();
  for (const p of [`/admin/content/together-posts/${SLUG}/`, "/admin/content/articles/new/", "/admin/content/together-posts/new/", "/admin/media/"]) {
    for (const width of [375, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(p);
      await page.waitForLoadState("networkidle");
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), `${p} @${width}`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${p} @${width}`).toBeLessThanOrEqual(width);
    }
  }
  await ctx.close();
});

test("signed out, the editor redirects to sign-in and its APIs answer 401", async ({ request }) => {
  const res = await request.get("/admin/content/together-posts/new/", { maxRedirects: 0 });
  expect([302, 303, 307]).toContain(res.status());
  expect((await request.post("/api/admin/entries/", { data: {} })).status()).toBe(401);
  expect((await request.get("/api/admin/media/")).status()).toBe(401);
});
