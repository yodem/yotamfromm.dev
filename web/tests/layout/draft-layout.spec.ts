import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { getItems } from "../../src/lib/items";
import { itemPath } from "../../src/lib/routes";
import { expectNoOverflow, YOUTUBE_EMBED } from "../e2e/overflow";

// /content publish-check's layout gate (playwright.layout.config.ts): the draft's own page, before Yotam reviews it.
// The vitest gates read the Markdown; only a browser sees that a long code line or an embed breaks the page
// (kant-songs-gadfly-chorus, 2026-11-06).
const want = process.env.LAYOUT_ITEM ?? "";
const item = getItems({ includeDrafts: true }).find((i) => `${i.mode}/${i.slug}` === want);

test("LAYOUT_ITEM names an item", () => {
  expect(item, `no item "${want}" (expected <mode>/<slug>)`).toBeTruthy();
});

for (const [width, height] of [[375, 812], [1280, 900]] as const) {
  test(`${want} at ${width}px: fits the screen, no serious axe violations`, async ({ page }) => {
    test.skip(!item);
    await page.setViewportSize({ width, height });
    const res = await page.goto(itemPath(item!));
    expect(res?.status()).toBe(200);
    await expectNoOverflow(page);
    const { violations } = await new AxeBuilder({ page }).exclude(YOUTUBE_EMBED).analyze();
    const bad = violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" ;; ")}`);
    expect(bad).toEqual([]);
  });
}
