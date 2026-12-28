import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { MAX_RUNS_PER_WEEK, PIPELINE_MODES, RUN_STATUSES, SCHEDULE, STEP_TIMEOUT_MS, TOKEN_BUDGET_PER_RUN, USD_BUDGET_PER_RUN } from "../../src/lib/pipeline-runs/stages";
import { signInStub } from "./helpers";

// Runs against the stub server (admin 1001). The numbers on the page are read from the same constants the job uses.
const HOW = "/admin/ai/how/";

test.describe("admin: how the site works", () => {
  test("signed out is sent to sign-in", async ({ request }) => {
    const res = await request.get(HOW, { maxRedirects: 0 });
    expect([303, 307, 308]).toContain(res.status());
  });

  test("200 for the admin, and every number equals stages.ts", async ({ browser }) => {
    const ctx = await browser.newContext();
    await signInStub(ctx.request, "1001");
    const page = await ctx.newPage();
    const res = await page.goto(HOW);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveText("איך האתר עובד");
    const dd = (k: string) => page.locator(`[data-testid="how-limits"] dd[data-k="${k}"]`);
    expect(Number(await dd("runs").innerText())).toBe(MAX_RUNS_PER_WEEK);
    expect((await dd("tokens").innerText()).replace(/\D/g, "")).toBe(String(TOKEN_BUDGET_PER_RUN));
    expect((await dd("usd").innerText()).replace(/\D/g, "")).toBe(String(USD_BUDGET_PER_RUN));
    expect((await dd("timeout").innerText()).replace(/\D/g, "")).toBe(String(STEP_TIMEOUT_MS / 60_000));
    expect(Number(await dd("modes").innerText())).toBe(PIPELINE_MODES.length);
    await expect(page.locator('[data-testid="how-statuses"] li')).toHaveCount(RUN_STATUSES.length);
    // One job step per SCHEDULE entry, each followed by his own step, in order.
    const who = await page.locator('[data-testid="how-steps"] > li').evaluateAll((els) => els.map((e) => `${e.getAttribute("data-who")}${e.getAttribute("data-stage") ?? ""}`));
    expect(who).toEqual(SCHEDULE.flatMap((s) => [`job${s.stage}`, "you"]));
    // Not live unless PIPELINE_LIVE=1 is set on the server, and the page says so.
    await expect(page.locator("#how-live")).toBeVisible();
    await expect(page.locator(".how-live")).toHaveAttribute("data-live", process.env.PIPELINE_LIVE === "1" ? "on" : "off");
    for (const href of ["/admin/ai/runs/", "/admin/ai/topics/", "/admin/ai/voice/", "/admin/ai/style/", "/admin/content/"]) {
      await expect(page.locator(`main a[href="${href}"]`).first()).toBeVisible();
    }
    await ctx.close();
  });

  test("the admin home and the AI overview link to it", async ({ browser }) => {
    const ctx = await browser.newContext();
    await signInStub(ctx.request, "1001");
    const page = await ctx.newPage();
    // r10b AD1: the sidebar's AI group links it on every admin page; the AI overview links it in its text too.
    for (const p of ["/admin/", "/admin/ai/"]) {
      await page.goto(p);
      await expect(page.locator(`[data-admin-nav] a[href="${HOW}"]`), p).toHaveCount(1);
    }
    await expect(page.locator(`main a[href="${HOW}"]:not([data-admin-nav] a)`)).toHaveCount(1);
    await ctx.close();
  });

  for (const theme of ["light", "dark"] as const) {
    test(`axe 0, ${theme}`, async ({ browser }) => {
      const ctx = await browser.newContext({ colorScheme: theme });
      await signInStub(ctx.request, "1001");
      const page = await ctx.newPage();
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await page.goto(HOW);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const r = await new AxeBuilder({ page }).analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      await ctx.close();
    });
  }

  // After scripts/content/weekly/dry-run-preview.mjs ran against this server: E1_DRY_RUN=1 npx playwright test ...
  test("the dry run's rows are in /admin/ai/runs with both stages", async ({ browser }) => {
    test.skip(process.env.E1_DRY_RUN !== "1", "set E1_DRY_RUN=1 after running the dry-run script against this server");
    const ctx = await browser.newContext();
    await signInStub(ctx.request, "1001");
    const page = await ctx.newPage();
    await page.goto("/admin/ai/runs/");
    const card = page.locator(".ai-card", { hasText: "[stub] dry run" }).first();
    await expect(card).toBeVisible();
    await expect(page.locator("main")).toContainText("טיוטה מוכנה");
    await ctx.close();
  });
});
