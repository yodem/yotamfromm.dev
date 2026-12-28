import { expect, test } from "@playwright/test";
import { pageItems } from "../../src/lib/preview";
import { itemPath } from "../../src/lib/routes";
import { expectNoOverflow } from "./overflow";

// Every published item page at phone width, not only the first one per section (matrix.spec): a body block with a
// wide min-content (a long `pre` line, a table, an embed) can widen the reading column past the screen. That is how
// kant-songs-gadfly-chorus broke on phones (2026-11-06) while the first together post, the one the matrix loads, was
// fine. A draft gets the same check before Yotam reviews it: tests/layout/draft-layout.spec.ts (/content publish-check).
const ITEMS = pageItems().map((i) => [`${i.mode}/${i.slug}`, itemPath(i)] as const);

test.use({ viewport: { width: 375, height: 812 } });

test("there are published items to check", () => {
  expect(ITEMS.length).toBeGreaterThan(0);
});

for (const [name, path] of ITEMS) {
  test(`no horizontal overflow at 375px: ${name}`, async ({ page }) => {
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expectNoOverflow(page);
  });
}
