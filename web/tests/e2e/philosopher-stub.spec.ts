import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { itemPath } from "../../src/lib/routes";
import { JEWISH_PHILOSOPHY, NEVER_LEADS } from "../../src/components/philosopher/order";
import { modeReading } from "../../src/lib/content";
import { stubSefaria, watchConsole } from "./helpers";
import { E2E_PUBLISHED } from "./published";

// P4 and P6 on the stub server, which publishes two of Yotam's real philosopher pieces in its scratch content
// (published.ts; the bare server has no published philosopher writing in round 2). The article reads in chapters
// from its own headings, with a working contents; the item page counts a view and shows "צפיות"; the blog lists
// the post; both themes pass axe at 375 px.
const BROWSER_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const ARTICLE = `/philosopher/articles/${E2E_PUBLISHED.find((x) => x.mode === "philosopher" && x.type === "article")!.slug}/`;
const POST = `/philosopher/posts/${E2E_PUBLISHED.find((x) => x.mode === "philosopher" && x.type === "post")!.slug}/`;

test("P4: the article has a chapter contents whose anchors land on its own headings", async ({ page }) => {
  expect((await page.goto(ARTICLE))?.status()).toBe(200);
  const links = page.locator(".ph-chapters .ph-chapter > a");
  expect(await links.count()).toBeGreaterThanOrEqual(3);
  const hrefs = await links.evaluateAll((as) => as.map((a) => a.getAttribute("href")!));
  for (const href of hrefs) await expect(page.locator(`.read-body ${href}`)).toHaveCount(1);
  // the chapter names are the article's own headings, not "primary / secondary sources"
  const names = await links.allInnerTexts();
  expect(names.join(" ")).toContain("קאנט");
  await expect(page.locator("main h1")).toHaveCount(1);
  const last = links.last();
  await last.click();
  await expect(last).toHaveAttribute("aria-current", "location");
});

test("P6: the item page records a view and shows it as צפיות; the blog lists the post", async ({ page }) => {
  await page.goto(POST);
  const count = page.locator(".read-meta .view-count");
  await expect(count).toBeVisible();
  await expect(count).toContainText("צפי");
  await page.goto("/philosopher/blog/");
  await expect(page.locator(`.ph-blog-posts a[href="${POST}"]`)).toHaveCount(1);
});

test("P2/P8: the masthead lead is the newest Jewish-philosophy piece, never a Talmud one; the interests stay", async ({ page }) => {
  // The committed content now publishes real pieces (the Ashkenazi article is kabbalah-and-philosophy and the newest),
  // so the lead is derived from the rule in order.ts (the newest real piece in a Jewish-philosophy category), not
  // pinned to one slug. Reading pieces only: no projects.
  const reading = modeReading("philosopher").filter((i) => !i.sample);
  const expected = reading.find((i) => JEWISH_PHILOSOPHY.has(i.category))!;
  expect(expected, "some published Jewish-philosophy piece exists").toBeTruthy();
  expect(NEVER_LEADS.has(expected.category)).toBe(false);
  await page.goto("/philosopher/");
  await expect(page.locator(".scene-lead a.scene-cta")).toHaveAttribute("href", itemPath(expected));
  await expect(page.locator(".ph-interests")).toHaveCount(1);
});

test("P6 / r8: a developer project page records a view and shows the count once it is above zero", async ({ page, playwright, baseURL }) => {
  // r8 review: a zero count is hidden (no "0 צפיות"), and a headless-browser page load is not counted (bot UA), so one
  // view is recorded as a browser would from its own address; the project's page then shows it.
  const ctx = await playwright.request.newContext({ baseURL, extraHTTPHeaders: { "x-forwarded-for": "198.51.100.9" } });
  await ctx.post("/api/views/", { headers: { "content-type": "application/json", origin: baseURL!, "user-agent": `${BROWSER_UA} project` }, data: { mode: "developer", slug: "academic-writer" } });
  await ctx.dispose();
  await page.goto("/developer/projects/academic-writer/");
  await expect(page.locator(".item-head .view-count")).toBeVisible();
});

// A2 regression (r2 review, P1): Yotam's articles cite sources by bare URL, and a URL as link text has no break point.
// It widened the grid and scrolled the page sideways (86px at 1280 from the 14rem gloss column, up to 282px at 375).
// The published article has no such URL, so this puts the Ashkenazi article's real one into a gloss and the body.
const LONG_URL = "https://www.iranicaonline.org/articles/avicenna-iv/";
for (const theme of ["light", "dark"] as const) {
  for (const width of [375, 1280]) {
    test(`A2: a long URL in a footnote or the body does not scroll the article sideways at ${width} (${theme})`, async ({ browser, baseURL }) => {
      const ctx = await browser.newContext({ baseURL, viewport: { width, height: 900 } });
      await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
      const page = await ctx.newPage();
      expect((await page.goto(ARTICLE))?.status()).toBe(200);
      const injected = await page.evaluate((url) => {
        const link = () => Object.assign(document.createElement("a"), { href: url, textContent: url });
        const p = document.querySelector(".read-body p");
        p?.append(" ", link());
        let note = document.querySelector(".read-glosses li");
        if (!note) {
          // no footnotes in this article: add a glosses block where Reader renders one
          const div = Object.assign(document.createElement("div"), { className: "read-glosses" });
          div.innerHTML = '<section class="footnotes"><ol><li><p></p></li></ol></section>';
          document.querySelector(".read-layout")?.append(div);
          note = div.querySelector("li");
        }
        (note?.querySelector("p") ?? note)?.append(" ", link());
        return Boolean(p && note);
      }, LONG_URL);
      expect(injected).toBe(true);
      const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
      expect(sw).toBeLessThanOrEqual(iw);
      // the URL wraps inside its column: no link sits past either edge of the viewport
      const outside = await page.evaluate(
        () =>
          [...document.querySelectorAll(".read-body a, .read-glosses a")].filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && (r.left < 0 || r.right > window.innerWidth);
          }).length,
      );
      expect(outside).toBe(0);
      await ctx.close();
    });
  }
}

for (const theme of ["light", "dark"] as const) {
  for (const path of [ARTICLE, POST, "/philosopher/blog/"]) {
    test(`A2: axe 0 serious and no overflow at 375 on ${path} (${theme})`, async ({ browser, baseURL }) => {
      const ctx = await browser.newContext({ baseURL, viewport: { width: 375, height: 812 } });
      await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
      await stubSefaria(ctx); // the real linker is sefaria.spec.ts's job; Sefaria may refuse a CI machine
      const page = await ctx.newPage();
      const errors = watchConsole(page);
      expect((await page.goto(path))?.status()).toBe(200);
      const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
      expect(sw).toBeLessThanOrEqual(iw);
      const bad = (await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(bad.map((v) => v.id), path).toEqual([]);
      expect(errors).toEqual([]);
      await ctx.close();
    });
  }
}
