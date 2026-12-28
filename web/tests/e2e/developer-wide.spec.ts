import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { loadHowComponents } from "../../src/components/developer/how-i-work/components";
import { developerProjects, developerWriting } from "../../src/lib/content";
import { itemPath } from "../../src/lib/routes";

// r12 wide (Yotam, on a ~2000px screen): "look at the remaining space on the page" (the page block stopped at about
// 1000px against the start edge) and "look how the blogs looks broken" (after moving from the blog index, the sidebar
// turned into two columns: "Use with your agent" a letter wide beside "Post info", the contents card pushed out).
// For every published developer post and project and every How I work component page:
// - at 1440 and 2000: the sidebar is one column of full-width cards (each child >= 90% of its width) and no text in it is
//   squeezed (an element narrower than 8rem must fit its text on one line: a chip, a count, a label);
// - at 2000: the page block is centred (start and end free space within 2rem) and the article plus the sidebar take at
//   least 60% of the viewport;
// - no horizontal scroll at 320, 375 and 2560.
const PAGES: string[] = [
  ...developerWriting().map(itemPath),
  ...developerProjects().map(itemPath),
  ...loadHowComponents().map((c) => `/developer/how-i-work/${c.slug}/`),
];

async function sidebar(page: Page) {
  return page.evaluate(() => {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const side = document.querySelector<HTMLElement>(".dr-side");
    if (!side) return null;
    const sw = side.getBoundingClientRect().width - 2 * parseFloat(getComputedStyle(side).paddingInlineStart);
    const narrowKids = [...side.children]
      .filter((c) => getComputedStyle(c).display !== "none")
      .map((c) => ({ cls: c.className, ratio: c.getBoundingClientRect().width / sw }))
      .filter((c) => c.ratio < 0.9);
    const squeezed: string[] = [];
    for (const el of side.querySelectorAll<HTMLElement>("*")) {
      const own = [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim());
      if (!own.length) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || el.closest("[hidden], .sr-only")) continue;
      if (getComputedStyle(el).visibility === "hidden") continue;
      if (r.width >= 8 * rem) continue;
      // a narrow element is fine only when its text sits on one line
      // (its own text nodes only: an icon beside the text is not a line)
      const lh = parseFloat(getComputedStyle(el).fontSize);
      const tops: number[] = [];
      for (const n of own) {
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const x of range.getClientRects()) if (x.width > 0 && !tops.some((t) => Math.abs(t - x.top) < lh / 2)) tops.push(x.top);
      }
      if (tops.length > 1) squeezed.push(`${el.tagName}.${el.className} "${el.textContent!.trim().slice(0, 30)}" ${Math.round(r.width)}px, ${tops.length} lines`);
    }
    return { narrowKids, squeezed, kids: side.children.length };
  });
}

async function block(page: Page) {
  return page.evaluate(() => {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const vw = document.documentElement.clientWidth;
    const dr = document.querySelector(".dr")!.getBoundingClientRect();
    const main = document.querySelector(".dr-main")!.getBoundingClientRect();
    const side = document.querySelector(".dr-side")!.getBoundingClientRect();
    const head = document.querySelector(".dr-head")!.getBoundingClientRect();
    return {
      skew: Math.abs(dr.left - (vw - dr.right)) / rem,
      share: (Math.max(main.right, side.right) - Math.min(main.left, side.left)) / vw,
      headSpan: Math.abs(head.width - (side.right - main.left)) / rem,
    };
  });
}

const scrollsSideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

test.describe.configure({ mode: "parallel" });

for (const path of PAGES) {
  test(`${path}: one sidebar column, a centred wide block, no sideways scroll`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    expect((await page.goto(path))?.status()).toBe(200);
    for (const width of [1440, 2000]) {
      await page.setViewportSize({ width, height: 1100 });
      const s = await sidebar(page);
      expect(s, "the page has the article-and-sidebar layout").not.toBeNull();
      expect(s!.narrowKids, `${width}: every sidebar card spans the sidebar`).toEqual([]);
      expect(s!.squeezed, `${width}: no squeezed text in the sidebar`).toEqual([]);
    }
    const b = await block(page);
    expect(b.skew, "2000: start and end free space differ by at most 2rem").toBeLessThanOrEqual(2);
    expect(b.share, "2000: the article plus the sidebar take at least 60% of the viewport").toBeGreaterThanOrEqual(0.6);
    expect(b.headSpan, "2000: the title card spans the article plus the sidebar").toBeLessThanOrEqual(0.5);
    for (const width of [2560, 375, 320]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await scrollsSideways(page), `no horizontal scroll at ${width}`).toBe(false);
    }
  });
}

// The cause of the "broken blog": reading.css (loaded by the blog index and the How I work pages) stays on the page
// after a client-side move, and its "grid-area: contents" for .read-contents used to split the sidebar in two.
for (const from of ["/developer/blog/", "/developer/how-i-work/conventions/"]) {
  test(`after a client-side move from ${from}, the post's sidebar is still one column`, async ({ page }) => {
    await page.setViewportSize({ width: 2000, height: 1100 });
    await page.goto(from, { waitUntil: "networkidle" });
    const to = "/developer/blog/design-ab-trove/";
    // a client-side move, as a click on a link in the app does (the app router's push)
    await page.evaluate((href) => (window as unknown as { next: { router: { push: (h: string) => void } } }).next.router.push(href), to);
    await expect(page).toHaveURL(new RegExp(`${to}$`), { timeout: 15_000 });
    await expect(page.locator(".dr-side .dr-toc")).toBeVisible();
    const s = await sidebar(page);
    expect(s!.narrowKids).toEqual([]);
    expect(s!.squeezed).toEqual([]);
  });
}

for (const theme of ["light", "dark"] as const) {
  test(`axe: no serious or critical issue on a wide post and project (${theme})`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await page.setViewportSize({ width: 2000, height: 1100 });
    for (const path of ["/developer/blog/design-ab-trove/", "/developer/projects/orchestration/"]) {
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const r = await new AxeBuilder({ page }).analyze();
      const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" ;; ")}`);
      expect(bad, `${path} (${theme})`).toEqual([]);
    }
  });
}
