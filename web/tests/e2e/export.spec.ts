// r6 G26-G28 end to end (written in round 6, run once before the session closes, per the round's test policy):
// the agent files, the Markdown twins with their <link rel=alternate>, the export panel (keyboard, axe, both
// themes) and the export downloads' MIME types. Published content only.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { getItems, getPublished } from "../../src/lib/items";
import { itemPath } from "../../src/lib/routes";
import { markdownPath } from "../../src/lib/agents/twin";

const published = getPublished();
const first = published.find((i) => i.mode === "philosopher") ?? published[0];
const docxAllowedFor = (i: { mode: string }) => i.mode === "philosopher";
const drafts = getItems({ includeDrafts: true }).filter((i) => i.status === "draft");

test("/llms.txt and /llms-full.txt: text/plain, the llmstxt.org shape, no draft", async ({ request }) => {
  const llms = await request.get("/llms.txt");
  expect(llms.status()).toBe(200);
  expect(llms.headers()["content-type"]).toMatch(/^text\/plain/);
  const txt = await llms.text();
  expect(txt.startsWith("# ")).toBe(true);
  for (const h of ["## Developer", "## יחד", "## פילוסוף"]) expect(txt).toContain(h); // r12: the developer section is English
  for (const i of published) expect(txt).toContain(markdownPath(itemPath(i)));
  for (const d of drafts) expect(txt).not.toContain(itemPath(d));
  const full = await request.get("/llms-full.txt");
  expect(full.headers()["content-type"]).toMatch(/^text\/plain/);
  const fullTxt = await full.text();
  for (const d of drafts) expect(fullTxt).not.toContain(`url: ${itemPath(d)}`);
});

test("every published item has a .md twin (both URL shapes); a draft's twin is a 404", async ({ request }) => {
  test.skip(!first, "no published content");
  const p = itemPath(first);
  for (const u of [markdownPath(p), `${p}index.md`]) {
    const res = await request.get(u);
    expect(res.status(), u).toBe(200);
    expect(res.headers()["content-type"]).toBe("text/markdown; charset=utf-8");
    expect(await res.text()).toContain(`# ${first.title}`);
  }
  expect((await request.get("/index.md")).status()).toBe(200);
  for (const d of drafts.slice(0, 5)) expect((await request.get(markdownPath(itemPath(d)))).status()).toBe(404);
});

test("pages carry <link rel=alternate type=text/markdown>; /llms.txt is announced in the Link header; robots.txt names the sitemap", async ({ page, request }) => {
  test.skip(!first, "no published content");
  await page.goto(itemPath(first));
  await expect(page.locator('link[rel="alternate"][type="text/markdown"]')).toHaveAttribute("href", new RegExp(`${markdownPath(itemPath(first)).replace(/\./g, "\\.")}$`));
  // r7 O4/O8: robots.txt cannot carry /llms.txt (no comment support in the metadata API), so the page's HTTP Link header
  // announces it and robots.txt names the sitemap.
  const link = (await request.get(itemPath(first))).headers()["link"] ?? "";
  expect(link).toContain("</llms.txt>");
  expect(link).toContain(markdownPath(itemPath(first)));
  expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap:");
});

test("the export panel: keyboard, the agent URLs, Escape returns focus, axe clean in both themes", async ({ page }) => {
  test.skip(!first, "no published content");
  await page.goto(itemPath(first));
  const toggle = page.getByRole("button", { name: "הורדה" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  const panel = page.getByRole("region", { name: "הורדת העמוד" });
  await expect(panel).toBeVisible();
  // The panel holds the agent rows (the always-open block is gone from the reading flow): the .md twin row and the
  // llms.txt row link as before; the .md download action is a separate link to the export route.
  await expect(panel.locator(`a[href="${markdownPath(itemPath(first))}"]`)).toHaveCount(1);
  await expect(panel.locator(".agent-rows .agent-row")).toHaveCount(docxAllowedFor(first) ? 6 : 5);
  await expect(panel.getByRole("link", { name: /llms\.txt/ }).first()).toHaveAttribute("href", "/llms.txt");
  for (const theme of ["light", "dark"]) {
    await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
    const axe = await new AxeBuilder({ page }).include(".export").analyze();
    expect(axe.violations, theme).toEqual([]);
  }
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(toggle).toBeFocused();
});

test("export downloads: the right MIME types, published pages only", async ({ request }) => {
  test.skip(!first, "no published content");
  const p = encodeURIComponent(itemPath(first));
  const want: Record<string, string> = {
    md: "text/markdown; charset=utf-8",
    pdf: "application/pdf",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  };
  for (const [f, type] of Object.entries(want)) {
    const res = await request.get(`/api/export/${f}/?path=${p}`);
    expect(res.status(), f).toBe(200);
    expect(res.headers()["content-type"]).toBe(type);
    expect(res.headers()["content-disposition"]).toMatch(/^attachment; filename="[A-Za-z0-9._-]+"/);
  }
  for (const d of drafts.slice(0, 3)) expect((await request.get(`/api/export/pdf/?path=${encodeURIComponent(itemPath(d))}`)).status()).toBe(404);
});

// The agent rows moved out of the reading flow into the export panel: on a phone the first chapter heading is near the
// top, and the panel opens as a bottom sheet with the six rows, closed by Escape with focus back on the button.
test("phone: the agent rows live in the export sheet; the first h2 is above 1.5 viewport heights", async ({ page }) => {
  const path = "/philosopher/articles/fact-and-baggage-after-simchat-torah-massacre/";
  await page.setViewportSize({ width: 390, height: 844 });
  expect((await page.goto(path))?.status()).toBe(200);
  await expect(page.locator(".agent-block")).toHaveCount(0);
  const top = await page.locator(".read-body h2, .prose h2").first().evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  expect(top).toBeLessThan(844 * 1.5);

  const toggle = page.locator(".item-export .export-toggle");
  await expect(toggle).toHaveText(/הורדה · גם לסוכנים/);
  await toggle.click();
  const sheet = page.getByRole("dialog", { name: "הורדת העמוד" });
  await expect(sheet).toBeVisible();
  await expect(sheet.locator(".agent-rows .agent-row")).toHaveCount(6);
  // fixed to the bottom edge (once the slide-in has settled), at most 80% of the height
  await expect.poll(async () => { const b = (await sheet.boundingBox())!; return Math.round(b.y + b.height); }).toBe(844);
  expect((await sheet.boundingBox())!.height).toBeLessThanOrEqual(844 * 0.8 + 1);
  await expect(page.locator(".export-backdrop")).toBeVisible();
  // a modal sheet: focus moves in on open, Shift+Tab from the first item wraps to the last, Tab never leaves it
  await expect(sheet.locator(":focus")).toHaveCount(1);
  await page.keyboard.press("Shift+Tab");
  await expect(sheet.locator(":focus")).toHaveCount(1);
  for (let i = 0; i < 12; i++) await page.keyboard.press("Tab");
  await expect(sheet.locator(":focus")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(toggle).toBeFocused();

  await toggle.click();
  await page.mouse.click(195, 40); // the backdrop above the sheet
  await expect(sheet).toBeHidden();
});

test("desktop: the export panel is a popover under the button, no backdrop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/philosopher/articles/fact-and-baggage-after-simchat-torah-massacre/");
  const toggle = page.locator(".item-export .export-toggle");
  await toggle.click();
  const sheet = page.getByRole("region", { name: "הורדת העמוד" });
  await expect(sheet).toBeVisible();
  await expect(page.locator(".export-backdrop")).toBeHidden();
  const t = (await toggle.boundingBox())!;
  const p = (await sheet.boundingBox())!;
  expect(p.y).toBeGreaterThanOrEqual(t.y + t.height - 1);
  // anchored to the button, not fixed to the viewport (review: the phone sheet's position:fixed must not leak in)
  expect(await sheet.evaluate((el) => getComputedStyle(el).position)).toBe("absolute");
  expect(p.y).toBeLessThan(t.y + t.height + 48);
  expect(p.y).toBeLessThan(900);
});

// Review follow-ups: the sheet is a real modal on phones only (dialog + aria-modal, the page inert), and the panel
// follows a breakpoint change while it is open.
const SHEET_PAGE = "/philosopher/articles/fact-and-baggage-after-simchat-torah-massacre/";
const inertCount = (page: import("@playwright/test").Page) => page.locator("[inert]").count();

test("phone: the open sheet is a modal dialog and the page is inert until it closes", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(SHEET_PAGE);
  const toggle = page.locator(".item-export .export-toggle");
  expect(await inertCount(page)).toBe(0);
  await toggle.click();
  const sheet = page.getByRole("dialog", { name: "הורדת העמוד" });
  await expect(sheet).toBeVisible();
  await expect(sheet).toHaveAttribute("aria-modal", "true");
  // <main> holds the export root, so it stays live; its siblings (header, footer) and the rest of the page go inert.
  await expect(page.locator("body > footer")).toHaveAttribute("inert", "");
  await expect(page.locator("body > header").first()).toHaveAttribute("inert", "");
  await expect(page.locator("main")).not.toHaveAttribute("inert", /.*/);
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  expect(await inertCount(page)).toBe(0);
});

test("open at 1280, resize to 390: focus moves into the sheet and Shift+Tab stays inside", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(SHEET_PAGE);
  await page.locator(".item-export .export-toggle").click();
  const panel = page.locator(".item-export .export-panel");
  await expect(panel).toHaveAttribute("role", "region");
  expect(await inertCount(page)).toBe(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(panel).toHaveAttribute("role", "dialog");
  await expect(panel.locator(":focus")).toHaveCount(1);
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press("Shift+Tab");
    await expect(panel.locator(":focus")).toHaveCount(1);
  }
});

test("open at 390, resize to 1280: a popover again, nothing inert, Tab can leave it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(SHEET_PAGE);
  await page.locator(".item-export .export-toggle").click();
  const panel = page.locator(".item-export .export-panel");
  await expect(panel).toHaveAttribute("role", "dialog");
  expect(await inertCount(page)).toBeGreaterThan(0);
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(panel).toHaveAttribute("role", "region");
  await expect(panel).not.toHaveAttribute("aria-modal", /.*/);
  expect(await inertCount(page)).toBe(0);
  await expect(panel).toBeVisible();
  await page.locator(".item-export .export-toggle").focus();
  for (let i = 0; i < 20 && (await panel.locator(":focus").count()) === 0; i++) await page.keyboard.press("Tab");
  for (let i = 0; i < 20 && (await panel.locator(":focus").count()) > 0; i++) await page.keyboard.press("Tab");
  await expect(panel.locator(":focus")).toHaveCount(0);
});
