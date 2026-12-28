#!/usr/bin/env node
// End-to-end check of the running local draft preview (npm run preview:drafts, http://127.0.0.1:4400).
//   node scripts/verify-preview.mjs [--shots <dir>]
// 1. Crawls every same-site link from the home page: each must answer 200.
// 2. axe (all impacts) on key pages in light and dark: 0 violations.
// 3. Comments: post on a philosopher post and see it; a third link is rejected.
// 4. Newsletter: subscribe → the stub mail (admin outbox) → confirm link → unsubscribe link.
// 5. Admin: stub sign-in as 1001 → /admin; create a throwaway draft, edit its title, see it saved; delete a comment.
//    The throwaway file is removed at the end, so Yotam's content is untouched.
// 6. (retired in r7: the site search was removed)
// 7. Round 2 shell and engagement: no search icon, the collapsed mode toggle, the icon-only theme
//    toggle, no footer quote, "ניוזלטר" not "מכתב", article chapters, view counts, no Google request without an id.
// 8. Motion: reduced motion keeps every signature element visible; the typed margin finishes; doors react.
// 9. Optional screenshots (light/dark × 375/1280).
// Exit 0 only if every check passes. Comments and subscribers are in memory and vanish on restart.
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const BASE = process.env.PREVIEW_URL || "http://127.0.0.1:4400";
const shotsAt = process.argv.indexOf("--shots");
const SHOTS = shotsAt > -1 ? process.argv[shotsAt + 1] : null;
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? ` — ${detail}` : ""}`);
};
const browser = await chromium.launch();

// ---- 1. crawl
{
  const ctx = await browser.newContext({ baseURL: BASE });
  const seen = new Map();
  const queue = ["/"];
  while (queue.length && seen.size < 600) {
    const p = queue.shift();
    if (seen.has(p)) continue;
    const res = await ctx.request.get(p, { maxRedirects: 0 });
    seen.set(p, res.status());
    const type = res.headers()["content-type"] ?? "";
    if (res.status() !== 200 || !type.includes("text/html")) continue;
    const html = await res.text();
    for (const m of html.matchAll(/href="(\/[^"#?]*)/g)) {
      const href = m[1];
      if (href.startsWith("/_next") || href.startsWith("/api/") || href.startsWith("/admin") || /\.(xml|json|png|webp|ico|svg|txt)$/.test(href)) continue;
      if (!seen.has(href)) queue.push(href);
    }
  }
  const bad = [...seen].filter(([, s]) => s !== 200);
  check("every crawled route answers 200", bad.length === 0, `${seen.size} routes, ${bad.length} not 200${bad.length ? `: ${bad.slice(0, 8).map(([p, s]) => `${p} ${s}`).join(", ")}` : ""}`);
  for (const feed of ["/rss/all.xml", "/sitemap.xml"]) {
    const r = await ctx.request.get(feed);
    const t = await r.text();
    check(`${feed} 200 and free of drafts`, r.status() === 200 && !t.includes("bilaam-and-moses") && !t.includes("yahadutechnologia"), `status ${r.status()}`);
  }
  await ctx.close();
}

// ---- 2. axe, light and dark
const AXE_PAGES = [
  "/", "/developer/", "/developer/blog/", "/developer/projects/academic-writer/", "/developer/cv/",
  "/together/", "/together/posts/yahadutechnologia-01/", "/together/series/yahadutechnologia/",
  "/philosopher/", "/philosopher/blog/", "/philosopher/posts/bilaam-and-moses/", "/philosopher/articles/",
  "/philosopher/articles/ashkenazi-necessity-creation-limits-of-knowledge/",
  "/about/", "/contact/", "/privacy/",
];
for (const theme of ["light", "dark"]) {
  const ctx = await browser.newContext({ baseURL: BASE, colorScheme: theme });
  await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
  const page = await ctx.newPage();
  const found = [];
  for (const p of AXE_PAGES) {
    await page.goto(p);
    await page.waitForLoadState("networkidle").catch(() => {});
    const { violations } = await new AxeBuilder({ page }).analyze();
    for (const v of violations) found.push(`${p} ${v.id} (${v.nodes.length})`);
  }
  check(`axe 0 violations, ${theme}, ${AXE_PAGES.length} pages`, found.length === 0, found.slice(0, 10).join("; "));
  await ctx.close();
}

// ---- 3. comments
const POST = "/philosopher/posts/bilaam-and-moses/";
let commentId = null;
{
  const ctx = await browser.newContext({ baseURL: BASE, extraHTTPHeaders: { "x-forwarded-for": "10.77.0.1" } });
  const page = await ctx.newPage();
  await page.goto(POST);
  const marker = `תגובת בדיקה ${Date.now()}`;
  await page.getByLabel("שם לתצוגה").fill("קורא בדיקה");
  await page.getByLabel("תגובה", { exact: true }).fill(marker);
  await page.getByRole("button", { name: "פרסום תגובה" }).click();
  const item = page.locator(".comment", { hasText: marker });
  await item.waitFor({ timeout: 10000 }).catch(() => {});
  check("a comment posted on a philosopher post appears", (await item.count()) === 1);
  await page.reload();
  await page.locator(".comment", { hasText: marker }).waitFor({ timeout: 10000 }).catch(() => {}); // the list loads after hydration
  check("the comment is still there after a reload", (await page.locator(".comment", { hasText: marker }).count()) === 1);
  const list = await (await ctx.request.get("/api/comments/?mode=philosopher&slug=bilaam-and-moses")).json();
  commentId = list.comments.find((c) => c.body === marker)?.id ?? null;
  await page.getByLabel("תגובה", { exact: true }).fill("שלושה https://a.example https://b.example https://c.example");
  await page.getByRole("button", { name: "פרסום תגובה" }).click();
  const alert = page.locator('[role="alert"]:not(#__next-route-announcer__)');
  await alert.first().waitFor({ timeout: 10000 }).catch(() => {});
  check("a third link is rejected", ((await alert.allTextContents()).join(" ")).includes("עד 2 קישורים"));
  await ctx.close();
}

// ---- 4 + 5. admin (stub sign-in) and newsletter
const admin = await browser.newContext({ baseURL: BASE });
{
  const r = admin.request;
  const { csrfToken } = await (await r.get("/api/auth/csrf/")).json();
  await r.post("/api/auth/callback/stub/", { form: { csrfToken, userId: "1001", callbackUrl: "/", json: "true" }, maxRedirects: 0 });
  const session = await (await r.get("/api/auth/session/")).json();
  check("stub sign-in as user 1001", session?.user?.githubId === "1001");
  const page = await admin.newPage();
  const res = await page.goto("/admin/");
  check("/admin opens for the admin, Hebrew rtl", res.status() === 200 && (await page.locator("html").getAttribute("dir")) === "rtl" && (await page.getByRole("heading", { name: "לוח בקרה" }).count()) === 1);

  // newsletter: subscribe from the home page form (JS path)
  const reader = await browser.newContext({ baseURL: BASE, extraHTTPHeaders: { "x-forwarded-for": "10.77.0.2" } });
  const rp = await reader.newPage();
  await rp.goto("/");
  const email = `preview-${Date.now()}@example.com`;
  const form = rp.locator(".slot-subscribe").first();
  await form.getByLabel("כתובת מייל").fill(email);
  await form.getByRole("button", { name: "הרשמה" }).click();
  await form.getByRole("status").filter({ hasText: "מייל קבלת פנים" }).first().waitFor({ timeout: 10000 }).catch(() => {});
  check("subscribe answers with the success note", (await form.textContent()).includes("מייל קבלת פנים"));
  await page.goto("/admin/newsletter/");
  const mail = page.locator(".admin-outbox li", { hasText: email }).first();
  const subject = (await mail.count()) ? ((await mail.getAttribute("data-mail-subject")) ?? "") : "";
  const text = (await mail.count()) ? await mail.locator("pre").textContent() : "";
  check("the stub outbox holds the welcome mail for that address", subject.includes("ברוכים הבאים"), subject.slice(0, 80));
  const unsub = /https?:\/\/\S*\/api\/newsletter\/unsubscribe\/\S+/.exec(text ?? "")?.[0];
  check("the welcome mail carries an unsubscribe link", Boolean(unsub), (text ?? "").slice(0, 120));
  await page.goto("/admin/newsletter/");
  check("the admin counts the active subscriber", Number(await page.locator('[data-count="active"]').textContent()) >= 1);
  if (unsub) {
    await rp.goto(unsub); // GET shows a button; only the POST unsubscribes (mail scanners must not)
    await rp.getByRole("button", { name: "הסרה מהרשימה" }).click();
    const b = await rp.locator("body").innerText();
    check("the unsubscribe link works", b.includes("הוסרתם מהרשימה"), b.slice(0, 80));
    await page.goto("/admin/newsletter/");
    check("the admin counts the unsubscribe", Number(await page.locator('[data-count="unsubscribed"]').textContent()) >= 1);
  }
  await reader.close();

  // editor: a throwaway draft, then edit its title
  const slug = `preview-check-${Date.now().toString(36)}`;
  const file = path.join(process.cwd(), "content", "items", "together", `${slug}.md`);
  try {
    await page.goto("/admin/content/item/?mode=together");
    await page.getByLabel("מזהה (בכתובת)").fill(slug);
    await page.getByLabel("כותרת").fill("טיוטת בדיקה");
    await page.getByLabel("קטגוריה").fill("בדיקה");
    await page.getByLabel("גוף הטקסט (Markdown)").fill("גוף לבדיקה.");
    await page.getByRole("button", { name: "שמירה" }).click();
    await page.waitForURL(/saved=1/);
    await page.getByLabel("כותרת").fill("טיוטת בדיקה — כותרת חדשה");
    await page.getByRole("button", { name: "שמירה" }).click();
    await page.waitForURL(/saved=1/);
    const saved = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
    check("editing a draft's title in the editor is saved (form and file)", (await page.getByLabel("כותרת").inputValue()) === "טיוטת בדיקה — כותרת חדשה" && saved.includes("כותרת חדשה") && saved.includes("status: draft"));
  } finally {
    fs.rmSync(file, { force: true });
  }

  // moderation: delete the comment posted above
  await page.goto("/admin/comments/");
  if (commentId != null) {
    await page.getByLabel(`סיבת ההסרה של תגובה ${commentId}`).fill("בדיקת תצוגה מקדימה");
    await page.getByRole("button", { name: "הסרת התגובה" }).first().click();
    await page.getByText("התגובה הוסרה.").waitFor({ timeout: 10000 }).catch(() => {});
    const pub = await (await admin.request.get("/api/comments/?mode=philosopher&slug=bilaam-and-moses")).json();
    check("deleting a comment in /admin removes it from the post", !pub.comments.some((c) => c.id === commentId));
  } else check("deleting a comment in /admin removes it from the post", false, "no comment id");
}

// ---- 6b. round 2: shell, wording, chapters, views, analytics
{
  const ctx = await browser.newContext({ baseURL: BASE, extraHTTPHeaders: { "x-forwarded-for": "10.77.0.3" } });
  const page = await ctx.newPage();
  const google = [];
  page.on("request", (r) => { if (/googletagmanager|google-analytics/.test(r.url())) google.push(r.url()); });
  await page.goto("/philosopher/");
  check("S1 no site search: no search icon or popover in the header", (await page.locator(".search-trigger, .search-popover").count()) === 0, "");
  // S2: one mode shown, the other two collapsed, all three links named
  const modes = page.locator(".mode-toggle a");
  const collapsed = await page.locator('.mode-toggle a[data-collapsed="true"]').count();
  const current = await page.locator('.mode-toggle a[aria-current="true"]').count();
  check("S2 mode toggle: three links, the current one open, two collapsed", (await modes.count()) === 3 && collapsed === 2 && current === 1, `${await modes.count()} links, ${collapsed} collapsed`);
  // S3: the theme toggle has no visible words
  const themeText = (await page.locator(".theme-toggle").first().innerText().catch(() => "")).trim();
  check("S3 theme toggle: icon only, no visible words", themeText === "", JSON.stringify(themeText));
  // S5/S6/S7: no quote in the footer; the newsletter is ניוזלטר; the verse appears once on the home only
  await page.goto("/");
  const footerQuote = await page.locator("footer blockquote, footer .epigraph").count();
  const subscribe = (await page.locator(".slot-subscribe").allInnerTexts()).join(" ");
  check("S5 footer: no quote", footerQuote === 0);
  check("S6 newsletter is called ניוזלטר, never מכתב", subscribe.includes("ניוזלטר") && !subscribe.includes("מכתב"), `${await page.locator(".slot-subscribe").count()} newsletter blocks`);
  const quotes = await page.locator("blockquote").count();
  check("S7 home: one quote (Ecclesiastes 7:18)", quotes === 1, `${quotes} blockquotes`);
  // P4: an article in chapters
  await page.goto("/philosopher/articles/ashkenazi-necessity-creation-limits-of-knowledge/");
  const chapters = await page.locator(".ph-chapter-list > .ph-chapter").count();
  check("P4 article: a chapter contents list with anchors", chapters >= 3, `${chapters} chapters`);
  // P6: a headless browser is a bot and is not counted; a reader is counted once per day however often they reload
  const ART = "philosopher/ashkenazi-necessity-creation-limits-of-knowledge";
  const total = async () => (await (await ctx.request.get(`/api/views/?items=${ART}`)).json()).counts[ART];
  await page.waitForTimeout(1500);
  const before = await total();
  const reader = await browser.newContext({
    baseURL: BASE,
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36",
    extraHTTPHeaders: { "x-forwarded-for": `10.78.${Date.now() % 250}.${Math.floor(Math.random() * 250)}` },
  });
  const rp = await reader.newPage();
  for (let i = 0; i < 2; i++) {
    await rp.goto(`/${ART.replace("philosopher/", "philosopher/articles/")}/`);
    await rp.locator(".read-meta .view-count[data-views], .view-count[data-views]").first().waitFor({ timeout: 8000 }).catch(() => {});
    await rp.waitForTimeout(800);
  }
  const shown = await rp.locator(".view-count[data-views]").count();
  const after = await total();
  await reader.close();
  check("P6 views: the headless visit is not counted; a reader counts once over two loads, and it is shown", after - before === 1 && shown > 0, `before ${before}, after ${after}, ${shown} counts shown`);
  // P7: no NEXT_PUBLIC_GA_ID in the preview, so no banner and no request to Google
  const banner = await page.locator('section[aria-label*="עוגיות"], [data-consent-banner]').count();
  check("P7 without NEXT_PUBLIC_GA_ID: no request to Google, no banner", google.length === 0 && banner === 0, `${google.length} google requests, ${banner} banners`);
  await ctx.close();
}

// ---- 7. motion
{
  const reduced = await browser.newContext({ baseURL: BASE, reducedMotion: "reduce" });
  const p = await reduced.newPage();
  await p.goto("/");
  // the story (2026-10-28): one chapter per mode, each with its link, and one guide pose per mode
  const chapters = await p.locator(".home-chapter").count();
  const links = await p.locator(".home-chapter-link").count();
  const verse = await p.locator(".home-hero-verse").first().innerText().catch(() => "");
  check("reduced motion: the home shows the verse, three chapters and three links", chapters === 3 && links === 3 && verse.length > 0, `${chapters} chapters, ${links} links`);
  const hidden = await p.evaluate(() =>
    [...document.querySelectorAll("main h1, main h2, main h3, main p, main a")].filter((e) => {
      const s = getComputedStyle(e);
      return e.getClientRects().length && (Number(s.opacity) < 1 || s.visibility === "hidden");
    }).length,
  );
  check("reduced motion: no main text rests hidden or faded on home", hidden === 0, `${hidden} elements`);
  for (const route of ["/developer/", "/together/", "/philosopher/"]) {
    await p.goto(route);
    const h = await p.evaluate(() => [...document.querySelectorAll("main *")].filter((e) => e.getClientRects().length && Number(getComputedStyle(e).opacity) < 1 && e.textContent.trim()).length);
    check(`reduced motion: nothing faded on ${route}`, h === 0, `${h}`);
  }
  await reduced.close();

  const ctx = await browser.newContext({ baseURL: BASE, reducedMotion: "no-preference" });
  const page = await ctx.newPage();
  await page.goto("/");
  const figs = page.locator(".home-story-pose img");
  const nFigs = await figs.count();
  await page.evaluate(() => document.getElementById("home-story")?.scrollIntoView());
  const loaded = nFigs === 3 && (await figs.evaluateAll((imgs) => imgs.every((i) => i.complete && i.naturalWidth > 0)));
  check("home: each mode has its guide image and every image loads", loaded, `${nFigs} images`);
  await page.evaluate(() => {
    const r = document.querySelector(".home-chapter:last-of-type")?.getBoundingClientRect();
    if (r) scrollTo(0, scrollY + r.top + r.height / 2 - innerHeight / 2);
  });
  await page.waitForTimeout(300);
  const active = await page.evaluate(() => document.getElementById("home-story")?.dataset.active);
  check("home: scrolling to the last chapter shows its pose", active === "developer", `${active}`);
  const vt = await page.evaluate(() => [...document.styleSheets].some((s) => { try { return [...s.cssRules].some((r) => r.cssText.includes("view-transition")); } catch { return false; } }));
  check("View Transitions are declared (cross-document)", vt);
  await page.goto("/developer/");
  // R2 D1/S8: no sample agent run on the developer home.
  const devTyped = await page.locator(".type-once").count();
  check("developer: no sample agent run", devTyped === 0, `${devTyped}`);
  await page.goto("/together/");
  // r9 T4: the decorative seam was removed from the together home.
  check("together: no decorative seam", (await page.locator(".bt-seam").count()) === 0);
  await page.goto("/philosopher/");
  check("philosopher: the newest piece has the image reveal", (await page.locator(".ph-reveal .image-slot").count()) > 0);
  await ctx.close();
}

// ---- 8. screenshots
if (SHOTS) {
  fs.mkdirSync(SHOTS, { recursive: true });
  const pages = {
    home: "/", developer: "/developer/", together: "/together/", philosopher: "/philosopher/",
    "philosopher-blog": "/philosopher/blog/",
    "post-developer": "/developer/blog/claude-writes-codex-reviews/", "post-together": "/together/posts/yahadutechnologia-01/",
    "post-philosopher": "/philosopher/posts/bilaam-and-moses/", article: "/philosopher/articles/ashkenazi-necessity-creation-limits-of-knowledge/",
    admin: "/admin/content/",
  };
  for (const theme of ["light", "dark"]) {
    for (const width of [375, 1280]) {
      const ctx = await browser.newContext({ baseURL: BASE, colorScheme: theme, viewport: { width, height: 900 }, storageState: await admin.storageState() });
      await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
      const page = await ctx.newPage();
      for (const [name, p] of Object.entries(pages)) {
        await page.goto(p);
        await page.waitForLoadState("networkidle").catch(() => {});
        for (const el of await page.locator(".type-once").all()) await el.scrollIntoViewIfNeeded().catch(() => {});
        // a typed transcript must finish before the shot (it types once when it scrolls into view)
        await page.waitForFunction(() => !document.querySelector(".type-once[data-typing]"), null, { timeout: 20000 }).catch(() => {});
        // lazy covers load only near the viewport: walk the page once, then wait for every image
        await page.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
        });
        await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 15000 }).catch(() => {});
        await page.waitForTimeout(300);
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.screenshot({ path: path.join(SHOTS, `${name}-${theme}-${width}.png`), fullPage: true });
      }
      await ctx.close();
    }
  }
  console.log(`screenshots in ${SHOTS}`);
}

await admin.close();
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
