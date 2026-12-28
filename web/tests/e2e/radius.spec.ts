import { expect, test } from "@playwright/test";
import { itemPath } from "../../src/lib/routes";
import { E2E_PUBLISHED } from "./published";

// r4 review P1 / H4-10: nothing reads as a hard rectangle, across the modes. The developer hero and project entries, the file
// tab and body of the developer and together cards, and the article's meta line, comments and next-to-read computed a
// zero radius; each one present on a page must now compute a non-zero radius on every corner. Stub server (it
// publishes the fixtures), light and dark. tests/unit/radius.test.ts checks the same selectors in the CSS source.
const PIECE = itemPath(E2E_PUBLISHED.find((x) => x.mode === "philosopher" && x.type === "post")!);
const PAGES: Record<string, string[]> = {
  "/developer/": [".dev-hero", ".proj-item", ".proj-badge"],
  "/together/": [".card", ".card-body"],
  "/together/posts/": [".card", ".card-body"],
  [PIECE]: [".read-meta", ".slot-comments", ".read-next"],
};

for (const theme of ["light", "dark"] as const) {
  test.describe(`rounded pieces (${theme})`, () => {
    test.use({ viewport: { width: 1280, height: 900 } });
    for (const [path, sels] of Object.entries(PAGES)) {
      test(`${path}: ${sels.join(", ")} are rounded`, async ({ page }) => {
        await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
        expect((await page.goto(path))?.status()).toBe(200);
        let seen = 0;
        for (const sel of sels) {
          const radii = await page.locator(sel).evaluateAll((els) =>
            els
              .filter((e) => getComputedStyle(e).display !== "none")
              .map((e) => {
                const s = getComputedStyle(e);
                return [s.borderStartStartRadius, s.borderStartEndRadius, s.borderEndStartRadius, s.borderEndEndRadius];
              }),
          );
          seen += radii.length;
          for (const corners of radii) for (const c of corners) expect(parseFloat(c), `${path} ${sel} corner ${c}`).toBeGreaterThan(0);
        }
        expect(seen, `${path}: at least one of ${sels.join(", ")} is shown`).toBeGreaterThan(0);
      });
    }
  });
}
