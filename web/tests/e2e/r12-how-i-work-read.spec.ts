// r12 tasks 4 and 6: a "How I work" component with a Markdown body reads like a developer post (prompt block with a
// working copy button, the contents sidebar); the index opens with one epigraph whose Hebrew run is right-to-left.
import { readFileSync } from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGE = "/developer/how-i-work/working-modes/";
const INDEX = "/developer/how-i-work/";

test("the body renders with a prompt block whose Copy copies the source, and the contents sidebar", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, viewport: { width: 1280, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] });
  const page = await ctx.newPage();
  await page.goto(PAGE);
  await expect(page.locator("h1")).toHaveText("How I take a goal from idea to merged change");
  await expect(page.locator(".dr-standfirst")).toContainText("A heavy agent workflow matched plain Opus");
  await expect(page.locator(".dr-author")).toHaveText("Yotam Fromm");
  await expect(page.locator(".dr-byline img.dr-avatar")).toBeVisible();
  await expect(page.locator(".dr-byline .meta")).toContainText(/\d+ min read/);
  await expect(page.locator(".dr-body h2").first()).toBeVisible();
  await expect(page.locator('figure.dr-code[data-kind="terminal"]').first()).toBeVisible();
  const md = readFileSync(path.join(process.cwd(), "content/how-i-work/working-modes.md"), "utf8");
  const m = md.match(/```prompt\n([\s\S]*?)\n```/);
  expect(m).not.toBeNull();
  const fig = page.locator('figure.dr-code[data-kind="prompt"]').first();
  await expect(fig.locator(".dr-code-label")).toContainText("Prompt");
  await fig.locator(".dr-copy").click();
  await expect(fig.locator(".dr-copy")).toContainText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${m![1]}\n`);
  const side = page.locator(".dr-side");
  await expect(side).toBeVisible();
  expect(await side.locator("a[href^='#']").count()).toBeGreaterThanOrEqual(2);
  // the practices still follow the body, then the source and the next link
  await expect(page.locator(".hiw-practice").first()).toBeVisible();
  await expect(page.locator(".hiw-nav a").last()).toHaveAttribute("href", INDEX);
  await ctx.close();
});

test("the index opens with the epigraph: the Hebrew quote runs right-to-left, with its translation and source", async ({ page }) => {
  await page.goto(INDEX);
  const ep = page.locator(".hiw-epigraph");
  await expect(ep).toBeVisible();
  const he = ep.locator('[lang="he"]');
  await expect(he).toHaveText("אל תאמין בעצמך עד יום מותך");
  await expect(he).toHaveAttribute("dir", "rtl");
  expect(await he.evaluate((e) => getComputedStyle(e).direction)).toBe("rtl");
  await expect(ep).toContainText("Do not trust yourself until the day you die");
  await expect(ep).toContainText("Mishnah, Avot 2:4");
  await expect(ep).toContainText("So I try every tool before I keep it, and I keep checking that it gives more than it takes.");
  // under the title, before the cards
  const top = await ep.evaluate((e) => e.getBoundingClientRect().top);
  expect(top).toBeGreaterThan(await page.locator("h1").evaluate((e) => e.getBoundingClientRect().bottom));
  expect(top).toBeLessThan(await page.locator(".hiw-cards").evaluate((e) => e.getBoundingClientRect().top));
});

for (const theme of ["light", "dark"] as const) {
  test(`axe is clean on the index and the body page (${theme})`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    for (const p of [INDEX, PAGE]) {
      await page.goto(p);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const r = await new AxeBuilder({ page }).analyze();
      expect(r.violations.map((v) => `${p} ${v.id}: ${v.nodes.length}`)).toEqual([]);
    }
  });
}

test("no horizontal scroll at 320", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  for (const p of [INDEX, PAGE]) {
    await page.goto(p);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over, p).toBeLessThanOrEqual(0);
  }
});

for (const p of [INDEX, `${INDEX}tools/`]) {
  test(`no Hebrew letter on ${p} outside the epigraph's Hebrew run`, async ({ page }) => {
    await page.goto(p);
    const text = await page.evaluate(() => {
      const c = document.querySelector("main")!.cloneNode(true) as HTMLElement;
      c.querySelectorAll('[lang="he"]').forEach((n) => n.remove());
      return `${c.textContent} ${Array.from(c.querySelectorAll("[aria-label],[title],img[alt]")).map((n) => n.getAttribute("aria-label") ?? n.getAttribute("title") ?? n.getAttribute("alt")).join(" ")}`;
    });
    expect(text).not.toMatch(/[\u0590-\u05FF]/);
  });
}

test("index cards line up: equal heights in a row, the count line at the same place", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(INDEX);
  const rows = await page.evaluate(() =>
    Array.from(document.querySelectorAll(".hiw-card")).map((c) => ({ top: Math.round(c.getBoundingClientRect().top), h: Math.round(c.getBoundingClientRect().height), c: Math.round(c.querySelector(".hiw-card-count")!.getBoundingClientRect().bottom - c.getBoundingClientRect().top) })),
  );
  for (const a of rows) for (const b of rows) if (a.top === b.top) { expect(a.h).toBe(b.h); expect(a.c).toBe(b.c); }
});

test("the Hebrew line sits at the same left edge as the English lines", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(INDEX);
  const x = await page.evaluate(() => ["hiw-epigraph-he", "hiw-epigraph-en", "hiw-epigraph-line"].map((c) => Math.round(document.querySelector(`.${c}`)!.getBoundingClientRect().left)));
  expect(new Set(x).size).toBe(1);
});
