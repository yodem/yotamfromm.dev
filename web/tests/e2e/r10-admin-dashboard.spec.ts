import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs";
import path from "node:path";
import { safeLoad } from "js-yaml";
import { contentByMode, newComments, totalViews } from "../../src/components/admin/dashboard/counts";
import { COLLECTIONS } from "../../src/lib/cms/collections";
import { getItems, getPublished } from "../../src/lib/items";
import { stubViews } from "../../src/lib/analytics/stub";
import { MODES, type Mode } from "../../src/lib/schema";
import { signInStub } from "./helpers";

// r10b AD1 (R-UX-39): the admin dashboard and its grouped sidebar, against the stub server (admin 1001). The test
// counts with the same functions the page uses (dashboard/counts.ts), over the same content folder the server reads.
const CONTENT = process.env.E2E_CONTENT_DIR || path.join(process.cwd(), ".e2e-content");
const ADMIN = "1001";

const ROUTES = [
  "/admin/",
  "/admin/content/",
  ...COLLECTIONS.map((c) => `/admin/content/${c.key}/`),
  "/admin/media/",
  "/admin/comments/",
  "/admin/newsletter/",
  "/admin/ai/",
  "/admin/ai/how/",
  "/admin/ai/runs/",
  "/admin/ai/topics/",
  "/admin/ai/voice/",
  "/admin/ai/style/",
  "/admin/runs/",
  "/admin/topics/",
  "/admin/analytics/",
  "/admin/analytics/agents/",
];

function store() {
  process.env.CONTENT_DIR = CONTENT;
  const items = getItems({ includeDrafts: true });
  const labels = JSON.parse(fs.readFileSync(path.join(CONTENT, "labels.json"), "utf8")) as { series?: Record<string, { mode: Mode }> };
  const topicsFile = path.join(CONTENT, "topics.yaml");
  const topics = fs.existsSync(topicsFile) ? ((safeLoad(fs.readFileSync(topicsFile, "utf8")) as { topics: { status: string }[] }).topics ?? []) : [];
  return {
    items,
    published: getPublished(),
    content: contentByMode(items, Object.values(labels.series ?? {}).map((s) => s.mode)),
    drafts: items.filter((i) => i.status === "draft").length,
    proposedTopics: topics.filter((t) => t.status === "proposed").length,
  };
}

async function admin(page: Page) {
  await signInStub(page.context().request, ADMIN);
}

/** The count a waiting row shows, or 0 when the row is absent (only open items are listed). */
async function waitingCount(page: Page, key: string): Promise<number> {
  const row = page.locator(`[data-block="waiting"] li[data-key="${key}"]`);
  return (await row.count()) ? Number(await row.getAttribute("data-count")) : 0;
}

test.describe("admin dashboard (R-UX-39)", () => {
  test("every admin route: 200 for the admin, sign-in redirect for a signed-out visitor", async ({ browser, request }) => {
    for (const r of ROUTES) {
      const res = await request.get(r, { maxRedirects: 0 });
      expect([303, 307, 308], r).toContain(res.status());
      expect(res.headers()["location"], r).toContain("/api/auth/signin/");
    }
    const ctx = await browser.newContext();
    await signInStub(ctx.request, ADMIN);
    for (const r of ROUTES) expect((await ctx.request.get(r)).status(), r).toBe(200);
    await ctx.close();
  });

  test("the four blocks, in order, inside the first 1.5 viewports at 1280x800", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await admin(page);
    await page.goto("/admin/");
    const blocks = page.locator(".adm-dash > [data-block]");
    expect(await blocks.evaluateAll((els) => els.map((e) => e.getAttribute("data-block")))).toEqual(["waiting", "content", "reading", "recent"]);
    const tops: number[] = [];
    for (const b of ["waiting", "content", "reading", "recent"]) {
      const box = await page.locator(`[data-block="${b}"]`).boundingBox();
      expect(box, b).not.toBeNull();
      expect(box!.y, b).toBeLessThan(800 * 1.5);
      tops.push(box!.y);
    }
    // Reading order: waiting above content, content above reading and recent (which share a row).
    expect(tops[0]).toBeLessThan(tops[1]);
    expect(tops[1]).toBeLessThan(tops[2]);
    expect(tops[2]).toBeLessThanOrEqual(tops[3]);
    // The waiting block starts in the first viewport.
    expect(tops[0]).toBeLessThan(800);
  });

  test("the counts equal what the stores return", async ({ page }) => {
    await admin(page);
    // The stub server's scratch content is shared with other specs running in parallel (admin-cms-list creates,
    // publishes and trashes its own entry), so the page and the files are read again until both agree.
    await expect(async () => {
      const s = store();
      await page.goto("/admin/");
      // Content: per mode, per type, published and drafts; series per mode.
      for (const m of s.content) {
        const card = page.locator(`[data-mode-card="${m.mode}"]`);
        await expect(card).toHaveCount(1);
        const rows = await card.locator("tbody tr").evaluateAll((els) =>
          els.map((e) => ({ type: e.getAttribute("data-type"), published: Number(e.getAttribute("data-published")), draft: Number(e.getAttribute("data-draft")) })),
        );
        expect(rows, m.mode).toEqual(m.types);
        expect(Number(await card.locator("[data-series]").getAttribute("data-series"))).toBe(m.series);
      }
      // Waiting: CMS drafts and proposed topics from the files; comments and runs from their admin screens.
      expect(await waitingCount(page, "cmsDrafts")).toBe(s.drafts);
      expect(await waitingCount(page, "topics")).toBe(s.proposedTopics);
      // Reading (stub server): the labelled stub dataset, 7 and 30 days, and the top 5.
      await expect(page.locator('[data-block="reading"]')).toHaveAttribute("data-state", "stub");
      for (const r of ["week", "month"] as const) {
        expect(Number(await page.locator(`[data-range="${r}"] dd`).getAttribute("data-views")), r).toBe(totalViews(stubViews(s.published, r)));
      }
      const top = await page.locator(".adm-top li").evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-views"))));
      const expected = [...stubViews(s.published, "month").values()].sort((a, b) => b - a).slice(0, 5);
      expect(top).toEqual(expected);
      // Recent: the 5 newest changes, newest first.
      const recent = await page.locator(".adm-recent-list li").evaluateAll((els) => els.map((e) => e.getAttribute("data-id")));
      const newest = [...s.items]
        .map((i) => ({ id: `${i.mode}/${i.slug}`, changed: i.updatedAt ?? i.publishedAt }))
        .sort((a, b) => b.changed.localeCompare(a.changed) || (a.id < b.id ? -1 : 1))
        .slice(0, 5)
        .map((x) => x.id);
      expect(recent).toEqual(newest);
    }).toPass({ timeout: 30_000 });

    const shown = { comments: await waitingCount(page, "comments"), proposals: await waitingCount(page, "proposals") };
    await page.goto("/admin/comments/");
    const comments = await page.locator(".admin-comments > li").evaluateAll((els) =>
      els.map((e) => ({ status: e.getAttribute("data-status") ?? "", createdAt: e.querySelector("time")?.getAttribute("datetime") ?? "" })),
    );
    expect(shown.comments).toBe(newComments(comments, new Date(), 7));
    await page.goto("/admin/runs/");
    expect(shown.proposals).toBe(await page.locator('section[aria-labelledby="runs-awaiting"] [data-run]').count());
  });

  test("the sidebar: groups by area, content indented by mode, the current page marked", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await admin(page);
    await page.goto("/admin/");
    const nav = page.locator("[data-admin-nav] nav");
    expect(await nav.locator(".adm-nav-group").evaluateAll((els) => els.map((e) => e.getAttribute("data-group")))).toEqual([
      "overview",
      "content",
      "audience",
      "ai",
      "media",
      "analytics",
    ]);
    const content = nav.locator('[data-group="content"]');
    const head = await content.locator(".admin-side-head").boundingBox();
    for (const m of MODES) {
      const sub = content.locator(`.adm-nav-sub:has(.adm-mode[data-mode="${m}"])`);
      await expect(sub, m).toHaveCount(1);
      const links = sub.locator("ul a");
      const want = COLLECTIONS.filter((c) => c.source === "items" && c.filter.mode === m).map((c) => `/admin/content/${c.key}/`);
      expect(await links.evaluateAll((els) => els.map((e) => e.getAttribute("href")))).toEqual(want);
      // Indented: in RTL the nested links end further from the start (right) edge than the group heading.
      const box = await links.first().boundingBox();
      expect(box!.x + box!.width, m).toBeLessThan(head!.x + head!.width - 8);
    }
    await expect(nav.locator('a[aria-current="page"]')).toHaveCount(1);
    await expect(nav.locator('a[aria-current="page"]')).toHaveAttribute("href", "/admin/");
    await page.goto("/admin/content/articles/");
    await expect(nav.locator('a[aria-current="page"]')).toHaveAttribute("href", "/admin/content/articles/");
    await page.goto("/admin/ai/runs/");
    await expect(nav.locator('a[aria-current="page"]')).toHaveAttribute("href", "/admin/ai/runs/");
  });

  test("on a phone the sidebar is a drawer that opens on screen, with no sideways scroll", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await admin(page);
    await page.goto("/admin/");
    const button = page.locator(".adm-drawer-button");
    const nav = page.locator("[data-admin-nav] nav");
    await expect(button).toBeVisible();
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(nav).toBeHidden();
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(nav).toBeVisible();
    const box = await button.boundingBox();
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(375);
    await page.keyboard.press("Escape");
    await expect(nav).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });

  for (const theme of ["light", "dark"] as const) {
    test(`axe 0, ${theme}`, async ({ browser }) => {
      const ctx = await browser.newContext({ colorScheme: theme, viewport: { width: 1280, height: 800 } });
      await signInStub(ctx.request, ADMIN);
      const page = await ctx.newPage();
      await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
      for (const p of ["/admin/", "/admin/content/", "/admin/ai/runs/"]) {
        await page.goto(p);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        const r = await new AxeBuilder({ page }).analyze();
        expect(r.violations.map((v) => `${p} ${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      }
      await ctx.close();
    });
  }
});
