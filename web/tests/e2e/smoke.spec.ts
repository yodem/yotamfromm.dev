import { expect, test } from "@playwright/test";
import { modeOfPath, SCENE_OF } from "../../src/lib/modes";
import { publicRoutes } from "../../src/lib/routes";
import { FEEDS } from "../../src/lib/rss";
import { EPIGRAPH } from "../../src/lib/site";
import { navProjects } from "./from-content";

// v3 smoke (Phase 1 Task 3): no locale prefix, one header on every page. Hebrew and right-to-left everywhere except the
// developer section (r12), which is English and left-to-right.
const routes = publicRoutes();

test("route list is non-trivial and has no locale prefix", () => {
  // Round 2: only the developer projects are published, so the list is the static pages plus those.
  expect(routes.length).toBeGreaterThan(15);
  expect(routes.some((r) => /^\/(en|he)(\/|$)/.test(r))).toBe(false);
});

test.describe("every public route", () => {
  for (const route of routes) {
    test(`GET ${route}`, async ({ request }) => {
      const res = await request.get(route);
      expect(res.status()).toBe(200);
      const html = await res.text();
      const dev = route.startsWith("/developer/");
      expect(html, "html lang/dir").toMatch(dev ? /<html[^>]*\blang="en"[^>]*\bdir="ltr"/ : /<html[^>]*\blang="he"[^>]*\bdir="rtl"/);
      // the name links to the home page on every page; r8 G2: the SiteMark icon now sits inside the brand link
      expect(html).toMatch(dev ? /<a class="brand" href="\/">(?:(?!<\/a>).)*Yotam Fromm<\/a>/s : /<a class="brand" href="\/">(?:(?!<\/a>).)*יותם פרום<\/a>/s);
      // the persistent header: section nav, mode toggle, skip link
      expect(html).toMatch(/<nav class="section-nav" aria-label="[^"]+"><ul><li>/);
      expect(html).toMatch(/<div class="mode-toggle" role="group" aria-label="[^"]+">/);
      expect(html).toContain('href="#main"');
      // S5/S7: Ecclesiastes 7:18 appears once, in the home hero; never in the footer or on other pages
      // (the HTML also carries the RSC payload, so home counts its text at least once; home.spec counts the visible one)
      if (route === "/") expect(html, "the verse on home").toContain(EPIGRAPH);
      else expect(html, "no verse off the home page").not.toContain(EPIGRAPH);
      expect(html).not.toMatch(/Reading this year|קורא השנה/);
      const mode = modeOfPath(route);
      expect(html).toContain(`data-scene="${SCENE_OF[mode ?? "home"]}"`);
    });
  }
});

test("every /philosopher and /together page has the nav bar with you-are-here marked", async ({ request }) => {
  const pages = routes.filter((r) => /^\/(philosopher|together)\//.test(r));
  expect(pages.length).toBeGreaterThanOrEqual(4);
  for (const route of pages) {
    const html = await (await request.get(route)).text();
    const nav = html.match(/<nav class="section-nav"[\s\S]*?<\/nav>/)?.[0] ?? "";
    expect(nav, route).not.toBe("");
    // 4-7: a mode's overview and section indexes (R6), then the 3 shared links
    expect((nav.match(/<li>/g) ?? []).length, `${route}: 4-7 sections`).toBeGreaterThanOrEqual(4);
    expect((nav.match(/<li>/g) ?? []).length).toBeLessThanOrEqual(7);
  }
  for (const [route, current] of [
    ["/philosopher/", "/philosopher/"],
    ["/philosopher/blog/", "/philosopher/blog/"],
    ["/philosopher/articles/", "/philosopher/articles/"],
    ["/together/", "/together/"],
    ["/together/posts/", "/together/posts/"],
    ["/together/series/", "/together/series/"],
    ["/philosopher/series/", "/philosopher/"],
    ["/developer/blog/", "/developer/blog/"],
    ["/developer/projects/", "/developer/projects/"],
    ...navProjects.map((p) => [p, "/developer/projects/"]),
  ]) {
    const html = await (await request.get(route)).text();
    const nav = html.match(/<nav class="section-nav"[\s\S]*?<\/nav>/)![0];
    expect(nav, route).toMatch(new RegExp(`<a (?=[^>]*href="${current}")(?=[^>]*aria-current="page")`));
    expect((nav.match(/aria-current="page"/g) ?? []).length, route).toBe(1);
  }
});

test("the mode toggle links each mode to its counterpart", async ({ request }) => {
  const html = await (await request.get("/developer/blog/")).text();
  const toggle = html.match(/<div class="mode-toggle"[\s\S]*?<\/div>/)![0];
  expect(toggle).toMatch(/<a (?=[^>]*href="\/developer\/blog\/")(?=[^>]*aria-current="true")/);
  expect(toggle).toContain('href="/together/posts/"'); // R6: every mode has a posts index
  expect(toggle).toContain('href="/philosopher/blog/"'); // R2 P3: writing maps to the philosopher blog
});

test("feeds answer XML without the contact address", async ({ request }) => {
  for (const f of FEEDS) {
    const res = await request.get(`/rss/${f}.xml`);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("xml");
    expect(await res.text()).not.toContain("yotamfromm123@gmail.com");
  }
});

test("drafts and removed v1 pages are 404", async ({ request }) => {
  for (const p of [
    // r8 D4: maagarim-reader is now a published project story, so it no longer belongs here; r8 D5: the three
    // owner-hidden projects 404 on their item routes.
    "/developer/projects/trove-reader-benchmark/", "/developer/projects/hebrew-linguistics-data/", "/developer/projects/hebrew-book-producer/",
    "/developer/work-with-me/", "/en/", "/he/phil/", "/phil/", "/dev/"]) {
    expect((await request.get(p)).status(), p).toBe(404);
  }
});

test("theme: system default, remembered in localStorage, data-theme before paint", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, colorScheme: "dark" });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "ערכת נושא כהה" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe("light");
  await page.goto("/philosopher/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await ctx.close();
});

test("phone: the תפריט button opens the sections", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, viewport: { width: 375, height: 812 } });
  const page = await ctx.newPage();
  await page.goto("/philosopher/");
  const button = page.getByRole("button", { name: "תפריט" });
  await expect(button).toBeVisible();
  await expect(page.locator(".section-nav")).toBeHidden();
  await button.click();
  await expect(page.locator(".section-nav")).toBeVisible();
  await ctx.close();
});

test("no console errors on load", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  for (const route of ["/", "/developer/", "/together/", "/philosopher/", "/philosopher/blog/", ...navProjects]) {
    await page.goto(route);
    await page.waitForLoadState("networkidle");
  }
  expect(errors).toEqual([]);
});
