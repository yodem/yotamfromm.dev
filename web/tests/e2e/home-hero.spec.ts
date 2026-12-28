import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// r10 (was r9c H7): the hero is the whole screen, one viewport tall and full width: the picture fills it, with a headline
// (r12: the page's h1; the name line is gone) and one line; nothing clipped or interactive; the sections are hero, stage, recent, newsletter.
// r11: one still picture per band (HomeHero.tsx BANDS: a breakpoint and a screen shape), each tested at its common screens and
// at both sides of every edge: 32rem, 48rem and 80rem wide; 3:4, 4:5, 7:5, 5:3 and 12:5 in shape; 35rem tall when wide.
const BANDS = {
  "hero-tall": [[360, 740], [375, 667], [390, 844], [430, 932], [511, 900]],
  "hero-sm": [[512, 900], [600, 960], [700, 1000], [767, 1024], [720, 960]],
  "hero-md": [[768, 1024], [820, 1180], [1024, 1366], [800, 1000], [721, 960]],
  "hero-lg": [[800, 800], [800, 999], [1024, 768], [1100, 800], [1279, 960], [600, 600]],
  "hero-xl": [[1180, 820], [1199, 800], [1200, 799], [1280, 800], [1280, 1024], [1440, 900], [1600, 1200], [1499, 900]],
  // r12: wide desktops get the scene as large as hero-xl's; short wide screens (a phone held sideways) the smaller, lower one
  "hero-pano": [[1500, 900], [1536, 864], [1920, 1080], [2000, 1000], [2560, 1080], [2560, 1440], [3440, 1440], [1280, 720], [960, 561], [2390, 1000]],
  "hero-pano-short": [[844, 390], [932, 430], [800, 480], [667, 375], [960, 560], [2560, 720], [3440, 900], [2880, 1200], [2400, 1000]],
} as const;
type Pose = keyof typeof BANDS;
/** where the characters' antenna tips are, as a share of each picture's height from its top (scripts/images/hero-tips.mjs) */
const TIPS: Record<Pose, number> = { "hero-tall": 0.446, "hero-sm": 0.333, "hero-md": 0.371, "hero-lg": 0.32, "hero-xl": 0.295, "hero-pano": 0.329, "hero-pano-short": 0.553 };

for (const [pose, sizes] of Object.entries(BANDS) as [Pose, readonly (readonly [number, number])[]][]) {
  for (const [width, height] of sizes) {
    test(`hero at ${width}x${height}: ${pose}, fills the screen, headline clear of the characters`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);
      await expect.poll(() => page.evaluate(() => (document.querySelector(".home-hero-img") as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      const r = await page.evaluate(() => {
        const hero = document.querySelector(".home-hero")!;
        const hb = hero.getBoundingClientRect();
        const el = hero.querySelector(".home-hero-img") as HTMLImageElement;
        const img = el.getBoundingClientRect();
        const text = hero.querySelector(".home-hero-text")!.getBoundingClientRect();
        const clipped = [...hero.querySelectorAll(".home-hero-text, .home-hero-text *")]
          .filter((e) => (e as HTMLElement).offsetParent !== null && getComputedStyle(e).display !== "inline")
          .filter((e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.className);
        // the verse too: its vowel marks overflow the line box by design, so it is checked for staying on screen, not for overflow
        const outside = [...hero.querySelectorAll(".home-hero-text, .home-hero-text *, .hero-epigraph, .hero-epigraph *")]
          .filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.bottom > hb.bottom + 1 || b.top < hb.top - 1 || b.right > innerWidth + 1 || b.left < -1); })
          .map((e) => e.className);
        return {
          bottom: hb.bottom, ih: innerHeight, clipped, outside, heroW: hb.width, heroH: hb.height, imgW: img.width, imgH: img.height,
          nw: el.naturalWidth, nh: el.naturalHeight, textBottom: text.bottom - hb.top,
          fit: getComputedStyle(el).objectFit, pos: getComputedStyle(el).objectPosition,
          a: hero.querySelectorAll("a").length, button: hero.querySelectorAll("button").length,
          imgs: hero.querySelectorAll(".home-hero-img").length, alt: el.getAttribute("alt") ?? "", src: el.currentSrc,
          h1: hero.querySelectorAll("h1").length,
          sections: [...document.querySelectorAll(".home > section")].map((s) => (s as HTMLElement).dataset.homeSection),
          sw: document.documentElement.scrollWidth,
        };
      });
      expect(r.src, "the band's picture").toContain(`/${pose}.webp`);
      expect(r.bottom).toBeLessThanOrEqual(r.ih + 1);
      expect(r.clipped).toEqual([]);
      expect(r.outside).toEqual([]);
      expect([r.a, r.button, r.imgs, r.h1]).toEqual([0, 0, 1, 1]);
      expect(r.alt.trim().length).toBeGreaterThan(10);
      expect(Math.max(Math.abs(r.imgW - r.heroW), Math.abs(r.imgH - r.heroH)), "the picture covers the hero").toBeLessThanOrEqual(1);
      // where the antenna tips land on screen, from the computed cover fit and its vertical anchor; the headline block ends
      // above them (a 1px touch passes: the block's box includes the line's padding, so the letters end a few pixels higher,
      // e.g. a 600x600 window)
      expect(r.fit).toBe("cover");
      const [px, py] = r.pos.split(" ");
      expect(px).toBe("50%");
      expect(py, "the anchor is a percentage").toMatch(/^\d+(\.\d+)?%$/);
      const scale = Math.max(r.heroW / r.nw, r.heroH / r.nh);
      const tips = (r.heroH - r.nh * scale) * (parseFloat(py) / 100) + TIPS[pose] * r.nh * scale;
      expect(r.textBottom, `headline ends at ${Math.round(r.textBottom)}px, the antennae start at ${Math.round(tips)}px`).toBeLessThanOrEqual(tips + 1);
      expect(r.sections).toEqual(["hero", "story", "recent", "newsletter"]);
      expect(r.sw).toBeLessThanOrEqual(width);
    });
  }
}

test("r12: the headline is the one h1, then the line; no name line, mode bar, quote or link inside the hero", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("main h1")).toHaveCount(1);
  await expect(page.locator("main h1")).toHaveText("פילוסופיה, טכנולוגיה ומה שביניהם.");
  await expect(page.locator("main h1")).toHaveClass(/home-hero-line/);
  await expect(page.locator(".home-hero-name")).toHaveCount(0);
  await expect(page.locator(".home-hero-text")).not.toContainText("יותם פרום");
  await expect(page).toHaveTitle(/יותם פרום/);
  await expect(page.locator(".home-hero-sub")).toHaveText("מוזמנים להצטרף אליי.");
  for (const sel of [".home-picker", ".home-hero-quote", "blockquote", ".home-panel", "a", "button"]) await expect(page.locator(`.home-hero ${sel}`), sel).toHaveCount(0);
});

test("r11: a phone held sideways has no room for the verse on the desk, so it gives way; elsewhere it shows", async ({ page }) => {
  for (const [width, height, shown] of [[844, 390, false], [932, 430, false], [390, 844, true], [1024, 768, true], [1280, 720, true]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.locator(".hero-epigraph"), `${width}x${height}`).toBeVisible({ visible: shown });
  }
});

// r12: small, calm movement is back (hero-motion.css): running when motion is welcome, none with reduced motion, and every
// moving layer stays inside the hero and below the headline block, sampled a few times as the dust drifts
test("r12: the hero moves a little when motion is welcome, inside the hero and below the headline", async ({ page }) => {
  for (const [width, height] of [[390, 844], [1440, 900], [2000, 1000], [844, 390], [768, 1024], [1024, 768]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    for (let k = 0; k < 3; k += 1) {
      if (k) await page.waitForTimeout(700);
      const r = await page.evaluate(() => {
        const hero = document.querySelector(".home-hero")!;
        const hb = hero.getBoundingClientRect();
        const text = hero.querySelector(".home-hero-text")!.getBoundingClientRect();
        const anims = document.getAnimations().filter((a) => hero.contains((a.effect as KeyframeEffect | null)?.target ?? null));
        const bad = anims
          .map((a) => (a.effect as KeyframeEffect).target as Element)
          .filter((e) => {
            const b = e.getBoundingClientRect();
            return b.top < text.bottom || b.bottom > hb.bottom + 1 || b.left < hb.left - 1 || b.right > hb.right + 1;
          })
          .map((e) => `${e.className} ${JSON.stringify(e.getBoundingClientRect())}`);
        return { n: anims.length, bad, text: text.bottom };
      });
      expect(r.n, `${width}x${height}: running animations`).toBeGreaterThan(10);
      expect(r.bad, `${width}x${height}: below the headline (${Math.round(r.text)}px) and inside the hero`).toEqual([]);
    }
  }
});

test("r12: with reduced motion the hero is a still: no animation, no moving layer shown", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, height] of [[390, 844], [600, 960], [768, 1024], [1024, 768], [1440, 900], [2000, 1000]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const n = await page.evaluate(() => document.getAnimations().filter((a) => document.querySelector(".home-hero")!.contains((a.effect as KeyframeEffect | null)?.target ?? null)).length);
    expect(n, `${width}x${height}`).toBe(0);
    await expect(page.locator(".hm-stage")).toBeHidden();
  }
});

for (const theme of ["light", "dark"] as const) {
  test(`hero axe 0, ${theme}`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const r = await new AxeBuilder({ page }).include(".home-hero").analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
}
