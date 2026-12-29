import { expect, test, type Page } from "@playwright/test";

// Round 2 layout regressions found in the integration review, made independent of how much content a build holds
// (the draft preview has many more parts and projects than the shipped build):
//   A2  /together/ at 375: a long series (many parts) widened the page's one grid track, so the hero was
//       clipped on the left and the page scrolled sideways.
//   D1  /developer/ at 1280: a tall explorer stretched the editor, and the open project centred itself in it,
//       leaving a blank gap under the tabs, so the first viewport showed no project.

const noSideScroll = (page: Page) =>
  page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));

test.describe("together at 375", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("a series with many parts does not widen the page", async ({ page }) => {
    await page.goto("/together/");
    // Stand in for a part badge: the same markup PartMark renders (r8 T2: the number only), inside a home section.
    await page.evaluate(() => {
      const home = document.querySelector(".bt-home")!;
      const band = document.createElement("section");
      band.className = "cards-section bt-section";
            band.innerHTML = `<ol><li><span class="bt-part">40</span></li></ol>`;
      home.insertBefore(band, home.children[1] ?? null);
    });
    const { sw, iw } = await noSideScroll(page);
    expect(sw, "horizontal scroll on /together/").toBeLessThanOrEqual(iw);
    for (const sel of [".scene", ".scene-title", ".scene-intro"]) { // r9 T4: the seam is gone
      // wait for the element to be laid out: on a loaded server a measurement taken mid-render came back null
      await expect(page.locator(sel).first()).toBeVisible();
      const box = (await page.locator(sel).first().boundingBox())!;
      expect(box.x, `${sel} starts inside the viewport`).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, `${sel} ends inside the viewport`).toBeLessThanOrEqual(iw + 0.5);
    }
  });
});

// B5.2, r6 G9: header, content and footer share one fluid box at every wide size, so their inline edges line up,
// and that box is the viewport less ~2.5% gutters (no centred max-width container, no large side gaps); on the home it is a
// centred 80% column (2026-10-27).
for (const vw of [1440, 1920, 2560]) {
  test.describe(`G9 header, content and footer edges at ${vw}`, () => {
    test.use({ viewport: { width: vw, height: 1080 } });
    for (const path of ["/", "/philosopher/", "/together/", "/developer/", "/philosopher/articles/", "/about/"]) {
      test(`${path}: header, main and footer share their inline edges`, async ({ page }) => {
        await page.goto(path);
        const box = (sel: string) =>
          page.locator(sel).first().evaluate((el) => {
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            return { start: r.left + parseFloat(cs.paddingLeft), end: r.right - parseFloat(cs.paddingRight) };
          });
        const header = await box(".site-header"); // r10: the glass pill's own edges (its content is inset inside it)
        const main = await box(path === "/" ? ".home-mode" : "main#main"); // the home hero is full-bleed; its other sections keep the gutter
        const footer = await box(".site-footer .footer-inner");
        for (const other of [header, footer]) {
          expect(Math.abs(other.start - main.start)).toBeLessThanOrEqual(1);
          expect(Math.abs(other.end - main.end)).toBeLessThanOrEqual(1);
        }
        if (path === "/") {
          // 2026-10-27: the home's content, header and footer are a centred 80% column (10% a side)
          expect(Math.abs(main.start - vw * 0.1), "home: left gutter 10%").toBeLessThanOrEqual(1);
          expect(Math.abs(vw - main.end - vw * 0.1), "home: right gutter 10%").toBeLessThanOrEqual(1);
        } else {
          expect(main.start, "left gutter at most ~3% of the width").toBeLessThanOrEqual(vw * 0.035);
          expect(vw - main.end, "right gutter at most ~3% of the width").toBeLessThanOrEqual(vw * 0.035);
        }
      });
    }
  });
}
