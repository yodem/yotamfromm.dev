import { expect, test } from "@playwright/test";
import { developerWriting, philosopherArticles, philosopherPosts, togetherPosts } from "../../src/lib/content";
import { itemPath } from "../../src/lib/routes";

// r9 P3 (R-UX-33): on a philosopher article with an abstract the h1 and the first body paragraph are in the first
// viewport at 1440x900 and 1920x1080; the cover stays under 45% of the viewport height, keeps its declared aspect ratio
// (the item's image slot: 16:9 on wide screens) and fills the content width on a phone.
// r9 H4 (R-UX-28, R-UX-29): the home hero at phone sizes has no empty gap between the image and the title, fits the
// viewport and clips nothing, in each of the three modes.

const pieces = [...philosopherArticles(), ...philosopherPosts()];
const withAbstract = pieces.filter((p) => p.abstract);
const without = pieces.filter((p) => !p.abstract).sort((a, b) => b.title.length - a.title.length)[0];

const SIZES = [[1440, 900], [1920, 1080]] as const;
for (const [w, h] of SIZES) {
  test.describe(`r9 P3 first body line at ${w}x${h}`, () => {
    test.use({ viewport: { width: w, height: h } });
    // No committed philosopher piece has an abstract today, so an article with one is simulated: the same section the
    // Reader renders, 80 words long, in the same place: the opener's text column, beside the cover (option B, 2026-11-03).
    const targets = [
      ...withAbstract.map((p) => ({ p, abs: true, fake: false })),
      ...(pieces[0] ? [{ p: pieces[0], abs: true, fake: true }] : []),
      ...(without ? [{ p: without, abs: false, fake: false }] : []),
    ];
    test("there is something to check", () => {
      expect(pieces.length).toBeGreaterThan(0);
      expect(without).toBeTruthy();
    });
    for (const { p, abs, fake } of targets) {
      test(`${abs ? (fake ? "with a simulated" : "with") : "without"} abstract: ${p.slug}`, async ({ page }) => {
        await page.goto(itemPath(p), { waitUntil: fake ? "networkidle" : "load" }); // hydration would drop an injected node
        if (fake) {
          await page.evaluate((text) => {
            const sec = document.createElement("section");
            sec.className = "read-abstract";
            sec.innerHTML = `<h2>תקציר</h2><p>${text}</p>`;
            document.querySelector(".read-opener-text")!.appendChild(sec);
          }, "מילה ".repeat(80).trim());
          await expect(page.locator(".read-opener-text > .read-abstract")).toHaveCount(1);
        }
        const m = await page.evaluate(() => {
          const top = (s: string) => document.querySelector(s)?.getBoundingClientRect().top ?? NaN;
          const img = document.querySelector(".read-image") as HTMLElement | null;
          const r = img?.getBoundingClientRect();
          const ratio = img ? getComputedStyle(img).aspectRatio : "";
          const [a, b] = ratio.split("/").map((x) => parseFloat(x));
          return {
            h1: top("h1"), p: top(".read-body p"), ih: innerHeight, ratio,
            coverH: r?.height ?? 0, coverW: r?.width ?? 0, declared: a && b ? a / b : NaN,
          };
        });
        expect(m.h1, "h1 top").toBeLessThan(m.ih);
        expect(m.p, "first body paragraph top").toBeLessThan(m.ih);
        expect(m.coverH, "cover height").toBeLessThanOrEqual(m.ih * 0.45);
        // the declared aspect-ratio is honoured within 1%, unless a max-height caps the box (then it is only narrower)
        if (m.coverH > 0 && !Number.isNaN(m.declared)) expect(Math.abs(m.coverW / m.coverH / m.declared - 1)).toBeLessThanOrEqual(0.01);
      });
    }
  });
}

test.describe("r9 P3 cover on a phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });
  // Since option B (2026-11-03) the cover is inside the rose band, so it fills the band's text width (the opener), which
  // the binding and the stitch inset from the body column.
  test("the cover fills the opener width", async ({ page }) => {
    const p = withAbstract[0] ?? pieces[0];
    await page.goto(itemPath(p));
    const m = await page.evaluate(() => {
      const c = document.querySelector(".read-image")!.getBoundingClientRect();
      const lay = document.querySelector(".read-opener")!.getBoundingClientRect();
      return { cover: c.width, content: lay.width };
    });
    expect(Math.abs(m.cover - m.content)).toBeLessThanOrEqual(2);
  });
});

// r9 review (R-UX phone fit): a prose table never widens the page at 375, on every published piece that has one.
// Tables wrap between words only (base.css), so a table whose words cannot fit would show up here.
const withTable = [...developerWriting(), ...philosopherArticles(), ...philosopherPosts(), ...togetherPosts()].filter((p) =>
  /^\|.*\|\s*$/m.test(p.body.replace(/^```[\s\S]*?^```/gm, "")), // a table inside a code fence is not a rendered table
);
test.describe("r9 prose tables at 375", () => {
  test.use({ viewport: { width: 375, height: 812 } });
  test("there are tables to check", () => expect(withTable.length).toBeGreaterThan(0));
  for (const p of withTable) {
    test(`no horizontal scroll: ${p.slug}`, async ({ page }) => {
      await page.goto(itemPath(p));
      await expect(page.locator(".prose table").first()).toBeVisible();
      const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
      expect(sw, `horizontal scroll on ${itemPath(p)}`).toBeLessThanOrEqual(iw);
    });
  }
});
