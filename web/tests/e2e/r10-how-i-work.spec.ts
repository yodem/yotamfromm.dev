// r10 H8 (R-SS-28): "How I work" as components. The index shows one card per component file (N from the data), every
// card's page answers 200 with its Trove source named, the next link walks the order, and axe is clean in both themes.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { loadHowComponents } from "../../src/components/developer/how-i-work/components";

const all = loadHowComponents();

test("the index shows one card per component, in order, then the principles", async ({ page }) => {
  const res = await page.goto("/developer/how-i-work/");
  expect(res?.status()).toBe(200);
  expect(all.length).toBeGreaterThanOrEqual(5);
  const cards = page.locator(".hiw-card");
  await expect(cards).toHaveCount(all.length);
  expect(await cards.evaluateAll((els) => els.map((e) => e.getAttribute("data-component")))).toEqual(all.map((c) => c.slug));
  for (const c of all) {
    const card = page.locator(`.hiw-card[data-component="${c.slug}"]`);
    await expect(card.locator("a")).toHaveAttribute("href", `/developer/how-i-work/${c.slug}/`);
    await expect(card).toContainText(c.title);
    await expect(card.locator(".hiw-card-count")).toContainText(/\d/);
  }
  await expect(page.locator(".how-principles")).toBeVisible();
  const cardsBottom = await page.locator(".hiw-cards").evaluate((e) => e.getBoundingClientRect().bottom);
  const principlesTop = await page.locator(".how-principles").evaluate((e) => e.getBoundingClientRect().top);
  expect(principlesTop).toBeGreaterThan(cardsBottom);
});

for (const c of all) {
  test(`${c.slug}: 200, source named, next link`, async ({ page }) => {
    const res = await page.goto(`/developer/how-i-work/${c.slug}/`);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveText(c.title);
    if (c.kind === "practices") {
      await expect(page.locator(".hiw-practice")).toHaveCount(c.practices.length);
      await expect(page.locator(".hiw-source")).toContainText("Personal · Way of Work & AI Practice");
      for (const p of c.source!.pages) await expect(page.locator(".hiw-source")).toContainText(`page ${p.page}`);
    } else {
      await expect(page.locator(".how-tool").first()).toBeVisible();
    }
    const i = all.indexOf(c);
    const next = all[i + 1];
    if (next) await expect(page.locator(".hiw-nav a").first()).toHaveAttribute("href", `/developer/how-i-work/${next.slug}/`);
    await expect(page.locator(".hiw-nav a").last()).toHaveAttribute("href", "/developer/how-i-work/");
  });
}

test("an unknown component is a 404", async ({ page }) => {
  expect((await page.goto("/developer/how-i-work/inventory/"))?.status()).toBe(404);
});

for (const theme of ["light", "dark"] as const) {
  test(`axe is clean on the index and every component page (${theme})`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    for (const path of ["/developer/how-i-work/", ...all.map((c) => `/developer/how-i-work/${c.slug}/`)]) {
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const r = await new AxeBuilder({ page }).analyze();
      expect(r.violations.map((v) => `${path} ${v.id}: ${v.nodes.length}`), `${path} ${theme}`).toEqual([]);
    }
  });
}
