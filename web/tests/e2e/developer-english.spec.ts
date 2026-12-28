import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { loadHowComponents } from "../../src/components/developer/how-i-work/components";
import { developerProjects, developerWriting, tagsOf } from "../../src/lib/content";
import { developerSeries } from "../../src/lib/agents/dev-series";
import { DEVELOPER_TAG_MAP } from "../../src/lib/redirects";
import { itemPath, modeTagPath } from "../../src/lib/routes";
import { watchConsole } from "./helpers";

// r12 task 3: the whole /developer/ section is English and left-to-right (lang="en" dir="ltr"); the home, together and
// philosopher stay Hebrew and right-to-left. Chrome (header, nav, breadcrumbs, footer, the export panel, next-to-read,
// page heads) has no Hebrew letter. Item and project text is excluded from the scan: it is rewritten in English
// separately, and until then each item says its own language (lang="he" dir="rtl" on its article).
const HEBREW = /[֐-׿]/;

const post = developerWriting()[0];
const project = developerProjects()[0];
const component = loadHowComponents().find((c) => c.kind === "practices") ?? loadHowComponents()[0];
const series = developerSeries()[0];
const tag = tagsOf("developer")[0];

// [label, path, kind]: "item" pages hold an item's own text in their head, "list" pages only chrome and cards.
const ROUTES: [string, string, "item" | "list"][] = [
  ["index", "/developer/", "list"],
  ["blog list", "/developer/blog/", "list"],
  ["blog post", itemPath(post), "item"],
  ["projects list", "/developer/projects/", "list"],
  ["project", itemPath(project), "item"],
  ["How I work", "/developer/how-i-work/", "list"],
  ["How I work component", `/developer/how-i-work/${component.slug}/`, "item"],
  ["CV", "/developer/cv/", "list"],
  ["tag", modeTagPath("developer", tag), "list"],
  ...(series ? ([["series", `/developer/series/${series.slug}/`, "list"]] as [string, string, "list"][]) : []),
];
const HEBREW_ROUTES: [string, string][] = [
  ["home", "/"],
  ["together", "/together/"],
  ["together posts", "/together/posts/"],
  ["philosopher", "/philosopher/"],
  ["philosopher blog", "/philosopher/blog/"],
];

// The chrome of a page as text: what a reader sees outside an item's own words. Item text (titles and summaries in
// cards and rows, the item body, the item's head, the last crumb, which is the item's title) is cut out first.
async function chromeText(page: Page, kind: "item" | "list"): Promise<string[]> {
  return page.evaluate((k) => {
    const out: string[] = [];
    const take = (sel: string, cut: string[]) => {
      for (const el of Array.from(document.querySelectorAll(sel))) {
        const clone = el.cloneNode(true) as HTMLElement;
        for (const c of cut) clone.querySelectorAll(c).forEach((n) => n.remove());
        // r14 (reader): the mode names "יחד" and "פילוסוף" stay Hebrew in the English chrome, marked lang="he".
        clone.querySelectorAll('[lang="he"]').forEach((n) => n.remove());
        // accessible names count as visible text for this purpose
        const names = Array.from(clone.querySelectorAll("[aria-label],[title],img[alt]")).map((n) => n.getAttribute("aria-label") ?? n.getAttribute("title") ?? n.getAttribute("alt") ?? "");
        out.push(`${sel}: ${clone.textContent ?? ""} ${names.join(" ")} ${clone.getAttribute("aria-label") ?? ""}`);
      }
    };
    take("a.skip", []);
    take("header.site-header", []);
    take("nav.crumbs", ['[aria-current="page"]']);
    take("footer.site-footer", []);
    take(".guide-avatar", []);
    take(".item-export", []);
    take(".agent-block", []);
    take(".contact-line", []);
    take(".subscribe, .slot-subscribe", []);
    // next to read: the heading and the meta line (type, date, views); the titles and summaries are items' own text
    take('section[aria-labelledby="next-h"]', [".row-title", ".row-summary", ".row-cover"]);
    take("section.item-tags", ["a"]);
    take(".item-head .meta", []);
    take(".dev-story-head", []);
    if (k === "list") {
      take(".page-head", []);
      take(".cards-section-head, .dev-series-strip-title, .dev-series-strip .dev-series-count, .dev-series-go, .how-lead, .how-updated, .dev-hero-action, .employer, .home-panel-title, .home-panel-text", []);
      take(".cv-intro, .cv-section-title, .cv-hint, .cv-download, .cv-more", [".cv-project-title"]);
      take(".card-type, .card-meta, .proj-badge, .cv-timeline", []);
      take(".guide-hint", []);
    }
    return out;
  }, kind);
}

for (const [label, path, kind] of ROUTES) {
  test(`${label} (${path}) is lang=en dir=ltr, in the developer scene`, async ({ page }) => {
    const errors = watchConsole(page);
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    const html = page.locator("html");
    await expect(html).toHaveAttribute("lang", "en");
    await expect(html).toHaveAttribute("dir", "ltr");
    await expect(html).toHaveAttribute("data-mode", "developer");
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute("content", "en_US");
    expect(await page.evaluate(() => getComputedStyle(document.body).direction)).toBe("ltr");
    expect(errors, `console errors on ${path}`).toEqual([]);
    void kind;
  });

  test(`${label} (${path}): no Hebrew letter in the chrome`, async ({ page }) => {
    await page.goto(path);
    const text = await chromeText(page, kind);
    expect(text.length).toBeGreaterThan(4);
    for (const t of text) expect(t, `Hebrew in ${t.slice(0, 120)}`).not.toMatch(HEBREW);
    // the reading-direction arrows: nothing in the English chrome points left along the line
    for (const t of text) expect(t, "a leftward arrow in the English chrome").not.toMatch(/[←‹«]/);
    if (kind === "list") {
      const title = await page.title();
      expect(title, "the <title>").not.toMatch(HEBREW);
      expect(title).toMatch(/Yotam Fromm$/);
    }
  });
}

test("the Hebrew sections keep lang=he dir=rtl, he_IL and the Hebrew chrome", async ({ page }) => {
  for (const [label, path] of HEBREW_ROUTES) {
    await page.goto(path);
    const html = page.locator("html");
    await expect(html, label).toHaveAttribute("lang", "he");
    await expect(html, label).toHaveAttribute("dir", "rtl");
    await expect(page.locator('meta[property="og:locale"]'), label).toHaveAttribute("content", "he_IL");
    await expect(page.locator("header.site-header"), label).toContainText("יותם פרום");
    await expect(page.locator("footer.site-footer"), label).toContainText("פרטיות");
  }
});

test("the English chrome says what it is: the header, the mode bar and the footer", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/developer/");
  const header = page.locator("header.site-header");
  await expect(header.locator("a.brand")).toHaveText("Yotam Fromm");
  await expect(header.locator("nav.section-nav")).toContainText("Overview");
  await expect(header.locator("nav.section-nav")).toContainText("Projects");
  await expect(header.locator("nav.section-nav")).toContainText("Blog");
  await expect(header.locator("nav.section-nav")).toContainText("CV");
  await expect(header.locator(".mode-toggle")).toContainText("Developer");
  await expect(header.locator(".mode-toggle")).toContainText("יחד");
  await expect(header.locator(".mode-toggle")).toContainText("פילוסוף");
  await expect(page.locator("footer.site-footer")).toContainText("Privacy");
  await expect(page.locator("footer.site-footer")).toContainText("RSS feed");
  await expect(page.locator("h1")).toHaveText("Developer");
});

test("an item page: the export panel, the contents and the next-to-read heading are English", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(itemPath(post));
  await expect(page.locator(".item-export .export-toggle")).toHaveText(/^Download · for agents too/);
  await expect(page.locator(".item-export")).toContainText("Copy a ready-made line for your agent");
  await expect(page.locator(".item-export")).toContainText("Every page here is open to agents too");
  await expect(page.locator("#next-h")).toHaveText("Next to read");
  await expect(page.locator(".item-head .meta").first()).toContainText(/Post|Article|Study|Project/);
  await expect(page.locator("#subscribe .subscribe-submit, .slot-subscribe .subscribe-submit").first()).toHaveText("Sign up");
});

test("the CV is English: sections, the timeline, the download, and the PDF", async ({ page, request }) => {
  await page.goto("/developer/cv/");
  await expect(page.locator("h1")).toHaveText("CV");
  await expect(page.locator(".cv-name")).toHaveText("Yotam Fromm");
  await expect(page.locator("#cv-timeline-title")).toHaveText("The road to today");
  await expect(page.locator(".cv-download button")).toHaveText("Download the CV (PDF)");
  const text = (await page.locator(".cv-page").innerText()).replace(/\s+/g, " ");
  // the facts are English; only the projects (items, rewritten separately) may still be Hebrew
  const cvOnly = await page.locator(".cv-page").evaluate((el) => {
    const c = el.cloneNode(true) as HTMLElement;
    c.querySelectorAll(".cv-projects").forEach((n) => n.remove());
    return c.textContent ?? "";
  });
  expect(cvOnly).not.toMatch(HEBREW);
  expect(text).toContain("Full Stack Engineer at Sefaria");
  expect(text).toContain("December 2019 to about August 2022 (2 years and 8 months)");
  const res = await request.get("/api/cv/pdf/");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("application/pdf");
  const body = (await res.body()).toString("latin1");
  expect(body.startsWith("%PDF-")).toBe(true);
  expect(body).toContain("/Lang (en-US)");
  expect(body).toContain("/Direction /L2R");
});

test("a Hebrew run inside an English page takes its own direction", async ({ page }) => {
  // Items not yet rewritten are Hebrew: their titles in the cards, and the article of an item page, are rtl; the
  // chrome around them stays ltr. (hebrew-book-producer, the one Hebrew page that stays, is hidden in the public build.)
  await page.goto("/developer/blog/");
  const titles = await page.locator(".card-title").evaluateAll((els) =>
    els.map((e) => ({ text: e.textContent ?? "", dir: getComputedStyle(e).direction })),
  );
  expect(titles.length).toBeGreaterThan(0);
  // a Hebrew title (an item not yet rewritten) says lang="he" dir="rtl" itself, even when it opens with a Latin word
  for (const t of titles) if (HEBREW.test(t.text)) expect(t.dir, t.text).toBe("rtl");
  expect(titles.filter((t) => !HEBREW.test(t.text)).every((t) => t.dir === "ltr")).toBe(true);
  expect(await page.locator("header.site-header").evaluate((e) => getComputedStyle(e).direction)).toBe("ltr");

  await page.goto(itemPath(project));
  const lang = await page.locator("article.item").getAttribute("lang");
  if (lang === "he") {
    await expect(page.locator("article.item")).toHaveAttribute("dir", "rtl");
    expect(await page.locator("article.item .dev-story, article.item .item-body").first().evaluate((e) => getComputedStyle(e).direction)).toBe("rtl");
    expect(await page.locator("h1").evaluate((e) => getComputedStyle(e).direction)).toBe("rtl");
  } else {
    await expect(page.locator("article.item")).not.toHaveAttribute("lang", /./);
  }
  expect(await page.locator("header.site-header").evaluate((e) => getComputedStyle(e).direction)).toBe("ltr");
  expect(await page.locator("footer.site-footer").evaluate((e) => getComputedStyle(e).direction)).toBe("ltr");
});

test("the breadcrumb arrows point along the reading direction: right on the English pages, left on the Hebrew ones", async ({ page }) => {
  const arrow = (selector: string) =>
    page.evaluate((sel) => {
      const el = document.querySelector(sel)!;
      return getComputedStyle(el, sel.includes("li") ? "::before" : null).transform;
    }, selector);
  await page.setViewportSize({ width: 1280, height: 900 });
  // the chevron is drawn pointing left; scaleX(-1) is matrix(-1, 0, 0, 1, 0, 0)
  await page.goto(itemPath(project));
  expect(await arrow("nav.crumbs li + li")).toBe("matrix(-1, 0, 0, 1, 0, 0)"); // developer (ltr): the separator points right
  await page.goto("/together/posts/");
  const firstTogether = await page.locator("main .card-grid a").first().getAttribute("href");
  if (firstTogether) {
    await page.goto(firstTogether);
    expect(await arrow("nav.crumbs li + li")).toBe("none"); // together (rtl): the separator points left, the way Hebrew reads
  }
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(itemPath(project));
  expect(await arrow(".crumb-arrow")).toBe("none"); // developer: the back arrow points left, at the parent
  if (firstTogether) {
    await page.goto(firstTogether);
    expect(await arrow(".crumb-arrow")).toBe("matrix(-1, 0, 0, 1, 0, 0)"); // together: the back arrow points right, at the parent
  }
});

test("the developer feed, llms.txt and the Markdown twins say they are English", async ({ request }) => {
  const rss = await (await request.get("/rss/developer.xml")).text();
  expect(rss).toContain("<language>en</language>");
  expect(rss).toContain("<title>Yotam Fromm: Developer</title>");
  const all = await (await request.get("/rss/all.xml")).text();
  expect(all).toContain("<language>he</language>");
  expect(all).toContain("<dc:language>en</dc:language>");
  const llms = await (await request.get("/llms.txt")).text();
  expect(llms).toContain("## Developer");
  expect(llms).toMatch(/developer\/blog\.md\)[^\n]*lang: en/);
  const md = await (await request.get("/developer/blog.md")).text();
  expect(md).toContain("# Blog");
  expect(md).toContain("The full page:");
  const twin = await (await request.get(`${itemPath(post).replace(/\/$/, "")}.md`)).text();
  expect(twin).toMatch(/^lang: (en|he)$/m);
});

test("every old Hebrew developer tag URL answers a permanent redirect to its English URL", async ({ request }) => {
  for (const [he, en] of Object.entries(DEVELOPER_TAG_MAP)) {
    for (const from of [`/developer/tags/${encodeURIComponent(he)}/`, `/developer/tags/${encodeURIComponent(he)}`]) {
      const res = await request.get(from, { maxRedirects: 0 });
      expect([307, 308], `${he} (${from}): ${res.status()}`).toContain(res.status());
      expect(res.status(), `${he} is permanent`).toBe(308);
      const location = new URL(res.headers()["location"], "http://x").pathname;
      // trailingSlash may add its own hop for the slash-less spelling; follow it by hand
      const hop = location === `/developer/tags/${en}/` ? location : new URL((await request.get(location, { maxRedirects: 0 })).headers()["location"], "http://x").pathname;
      expect(hop, from).toBe(`/developer/tags/${en}/`);
    }
    // a tag only a hidden or draft item carries (publishing: hebrew-book-producer) had no page before either
    if (tagsOf("developer").includes(en)) expect((await request.get(`/developer/tags/${en}/`)).status(), `/developer/tags/${en}/`).toBe(200);
  }
});

test.describe("fit and accessibility, both themes", () => {
  for (const [vw, vh] of [[375, 812], [1280, 900]] as const) {
    for (const theme of ["light", "dark"] as const) {
      for (const [label, path] of ROUTES) {
        test(`${label} at ${vw}, ${theme}: no horizontal scroll, axe serious/critical 0`, async ({ browser, baseURL }) => {
          const ctx = await browser.newContext({ baseURL, viewport: { width: vw, height: vh } });
          await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
          const page = await ctx.newPage();
          const errors = watchConsole(page);
          const res = await page.goto(path);
          expect(res?.status()).toBe(200);
          await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
          const { scrollWidth, innerWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
          expect(scrollWidth, `horizontal scroll on ${path}`).toBeLessThanOrEqual(innerWidth);
          const results = await new AxeBuilder({ page }).analyze();
          const bad = results.violations
            .filter((v) => v.impact === "serious" || v.impact === "critical")
            .map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 4).map((n) => n.target.join(" ") + " | " + (n.any[0]?.message ?? "")).join(" ;; ")}`);
          expect(bad, `axe on ${path}`).toEqual([]);
          expect(errors, `console errors on ${path}`).toEqual([]);
          await ctx.close();
        });
      }
    }
  }
});
