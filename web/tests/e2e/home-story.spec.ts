import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { FAN_SIZE, HOME_MODES } from "../../src/components/home/config";
import { newestItems } from "../../src/components/home/sample";
import { getPublished } from "../../src/lib/items";
import { MODE_HOME } from "../../src/lib/modes";
import { itemPath } from "../../src/lib/routes";
import { watchConsole } from "./helpers";

// The home story (2026-10-28, replacing the pinned stage of home-doors, home-r8 and home-stage-scroll): one chapter per
// mode in the config's order, each scrolling normally; the guide character is sticky beside them (a pill at the top on a
// phone) and shows the pose of the chapter in the middle of the screen; the text fades and rises in with CSS
// scroll-driven animations only where motion is welcome. Sets its own viewports.

type Home = { doors: Record<string, { title: string; short: string; enter: string }>; explain: Record<string, string>; more: Record<string, Record<"p1" | "p2" | "p3", string>> };
const HE = (JSON.parse(readFileSync(path.join(process.cwd(), "messages", "he.json"), "utf8")) as { home: Home }).home;
const SIZES = [{ width: 390, height: 844 }, { width: 1440, height: 900 }] as const;

async function open(page: Page, theme?: "light" | "dark") {
  if (theme) await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
  const res = await page.goto("/");
  expect(res?.status()).toBe(200);
}

/** Scroll so the chapter's middle is the viewport's middle (instant, then let the observer report). */
async function centre(page: Page, mode: string) {
  await page.evaluate((m) => {
    const r = document.getElementById(`home-chapter-${m}`)!.getBoundingClientRect();
    scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight / 2, behavior: "instant" });
  }, mode);
}

/** Every text block of a chapter: its computed opacity and transform (all must be whole and still). */
const texts = (page: Page, mode: string) =>
  page.evaluate((m) =>
    [...document.querySelectorAll<HTMLElement>(`#home-chapter-${m} .home-chapter-body :is(h2, p, a)`)].map((e) => {
      const s = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      return { text: (e.textContent ?? "").trim().slice(0, 20), opacity: Number(s.opacity), visibility: s.visibility, translate: s.translate, transform: s.transform, h: r.height };
    }),
  mode);

test.describe("home story", () => {
  for (const size of SIZES) {
    test.describe(`${size.width}`, () => {
      test.use({ viewport: size });

      test("three chapters in the config's order, each with its heading, short line, description, three paragraphs and link", async ({ page }) => {
        await open(page);
        const story = page.locator("#home-story");
        await expect(story).toHaveAttribute("data-home-section", "story");
        const chapters = story.locator("article.home-chapter");
        await expect(chapters).toHaveCount(HOME_MODES.length);
        for (const [i, m] of HOME_MODES.entries()) {
          const c = chapters.nth(i);
          await expect(c).toHaveAttribute("data-chapter", m);
          await expect(c.locator("h2")).toHaveText(HE.doors[m].title);
          await expect(c).toHaveAttribute("aria-labelledby", `home-chapter-${m}-title`);
          await expect(c.locator(".home-chapter-short")).toHaveText(HE.doors[m].short);
          await expect(c.locator(".home-chapter-lead")).toHaveText(HE.explain[m]);
          await expect(c.locator(".home-chapter-para")).toHaveText([HE.more[m].p1, HE.more[m].p2, HE.more[m].p3]);
          const link = c.locator(".home-chapter-body a");
          await expect(link).toHaveCount(1);
          await expect(link).toHaveText(HE.doors[m].enter);
          await expect(link).toHaveAttribute("href", MODE_HOME[m]);
        }
        // the chapters follow each other down the page, in order
        const tops = await chapters.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
        expect(tops).toEqual([...tops].sort((a, b) => a - b));
        // the page keeps one h1 (the hero's), and the sections are hero, story, recent, newsletter
        await expect(page.locator("main h1")).toHaveCount(1);
        await expect(page.locator(".home-hero h1")).toHaveCount(1);
        expect(await page.locator(".home > section").evaluateAll((s) => s.map((e) => (e as HTMLElement).dataset.homeSection))).toEqual(["hero", "story", "recent", "newsletter"]);
      });

      test("nothing is pinned: each chapter scrolls by with the page", async ({ page }) => {
        await open(page);
        for (const m of HOME_MODES) {
          await centre(page, m);
          const a = (await page.locator(`#home-chapter-${m}`).boundingBox())!;
          await page.evaluate(() => scrollBy({ top: 200, behavior: "instant" }));
          const b = (await page.locator(`#home-chapter-${m}`).boundingBox())!;
          expect(Math.round(a.y - b.y), m).toBe(200);
        }
      });

      test("the chapter in the middle of the screen sets the pose and the indicator; scrolling back reverses", async ({ page }) => {
        await open(page);
        const story = page.locator("#home-story");
        // before the story the first mode is marked (server HTML too)
        await expect(story).toHaveAttribute("data-active", HOME_MODES[0]);
        await expect(page.locator(`.home-story-pose[data-current]`)).toHaveAttribute("data-pose", HOME_MODES[0]);
        for (const m of [...HOME_MODES, ...[...HOME_MODES].reverse()]) {
          await centre(page, m);
          await expect(story).toHaveAttribute("data-active", m);
          await expect(page.locator(".home-story-pose[data-current]")).toHaveCount(1);
          await expect(page.locator(".home-story-pose[data-current]")).toHaveAttribute("data-pose", m);
          await expect(page.locator(".home-story-rail")).toHaveAttribute("data-mode", m);
          // the visible indicator (dots from 64rem, the bar on a phone) marks this step
          const steps = page.locator(size.width >= 1024 ? ".home-story-dots-step" : ".home-story-bar-step");
          await expect(steps.and(page.locator("[data-current]"))).toHaveAttribute("data-step", m);
          // the shown pose is the current one, and it is on screen
          await expect.poll(() => page.locator(`.home-story-pose[data-pose="${m}"]`).evaluate((e) => Number(getComputedStyle(e).opacity))).toBe(1);
          for (const o of HOME_MODES.filter((x) => x !== m)) {
            await expect.poll(() => page.locator(`.home-story-pose[data-pose="${o}"]`).evaluate((e) => Number(getComputedStyle(e).opacity))).toBe(0);
          }
          const pose = (await page.locator(`.home-story-pose[data-pose="${m}"]`).boundingBox())!;
          expect(pose.y).toBeGreaterThanOrEqual(0);
          expect(pose.y + pose.height).toBeLessThanOrEqual(size.height);
        }
      });

      test("the character sits at the inline start (the right, RTL) beside the text, or above it on a phone", async ({ page }) => {
        await open(page);
        await centre(page, HOME_MODES[1]);
        const pose = (await page.locator(".home-story-poses").boundingBox())!;
        const body = (await page.locator(`#home-chapter-${HOME_MODES[1]} .home-chapter-body`).boundingBox())!;
        if (size.width >= 1024) {
          expect(pose.x, "the pose is right of the text").toBeGreaterThanOrEqual(body.x + body.width);
          await expect(page.locator(".home-story-dots-pill")).toBeVisible();
          const dots = (await page.locator(".home-story-dots-pill").boundingBox())!;
          expect(dots.x + dots.width, "the dots are left of the text").toBeLessThanOrEqual(body.x);
        } else {
          await expect(page.locator(".home-story-dots-pill")).toBeHidden();
          await expect(page.locator(".home-story-bar")).toBeVisible();
          expect(pose.y, "the small pose is stuck at the top").toBeLessThan(size.height * 0.15);
          expect(pose.height).toBeLessThanOrEqual(64);
        }
      });

      test("no horizontal scroll; no text in a chapter is cut", async ({ page }) => {
        await open(page);
        for (const m of HOME_MODES) {
          await centre(page, m);
          const r = await page.evaluate(() => ({
            sw: document.documentElement.scrollWidth,
            iw: innerWidth,
            cut: [...document.querySelectorAll<HTMLElement>(".home-chapter-body :is(h2, p, a)")].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.className),
          }));
          expect(r.sw, m).toBeLessThanOrEqual(r.iw);
          expect(r.cut, m).toEqual([]);
        }
      });

      test("each chapter's text is whole once it is in view (motion allowed)", async ({ page }) => {
        await open(page);
        for (const m of HOME_MODES) {
          for (const sel of ["h2", ".home-chapter-lead", ".home-chapter-para >> nth=2", ".home-chapter-link"]) {
            const el = page.locator(`#home-chapter-${m} ${sel}`);
            await el.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
            await expect.poll(() => el.evaluate((e) => Number(getComputedStyle(e).opacity)), `${m} ${sel}`).toBe(1);
          }
        }
      });

      for (const theme of ["light", "dark"] as const) {
        test(`axe ${theme}: no serious or critical violation with each chapter in the middle`, async ({ page }) => {
          const errors = watchConsole(page);
          await page.emulateMedia({ reducedMotion: "reduce" }); // every text block whole while axe reads the colours
          await open(page, theme);
          await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
          for (const m of HOME_MODES) {
            await centre(page, m);
            await expect(page.locator("#home-story")).toHaveAttribute("data-active", m);
            const r = await new AxeBuilder({ page }).include("#home-story").analyze();
            const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical").map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
            expect(bad, m).toEqual([]);
          }
          expect(errors).toEqual([]);
        });
      }
    });
  }
});

// r14 (reader): the chapters are static cards again: one primary card (icon, h2, short line, description) and three small cards
// (icon, paragraph), all there at once; nothing reveals them, so with reduced motion or without script they are whole too.
async function cardsShape(page: Page) {
  for (const m of HOME_MODES) {
    const c = page.locator(`#home-chapter-${m}`);
    const lead = c.locator(".home-chapter-card");
    await expect(lead, m).toHaveCount(1);
    await expect(lead.locator("h2"), m).toHaveText(HE.doors[m].title);
    await expect(lead.locator(".home-chapter-short"), m).toHaveText(HE.doors[m].short);
    await expect(lead.locator(".home-chapter-lead"), m).toHaveText(HE.explain[m]);
    await expect(lead.locator(".home-card-icon"), m).toHaveCount(1);
    const more = c.locator(".home-more-card");
    await expect(more, m).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      await expect(more.nth(i).locator(".home-card-icon"), `${m} more ${i}`).toHaveCount(1);
      await expect(more.nth(i).locator("p"), `${m} more ${i}`).not.toBeEmpty();
    }
  }
}
const cardOpacities = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".home-chapter-card, .home-more-card")].map((e) => Number(getComputedStyle(e).opacity)));

test("each chapter is a primary card and three small cards, each with its icon", async ({ page }) => {
  await open(page);
  await cardsShape(page);
});

test("cards: reduced motion shows every card whole (opacity 1)", async ({ browser, baseURL }) => {
  const ctx = await context(browser, baseURL, { reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await open(page);
  await cardsShape(page);
  const o = await cardOpacities(page);
  expect(o).toHaveLength(HOME_MODES.length * 4);
  expect(o.every((x) => x === 1)).toBe(true);
  await ctx.close();
});

test("cards: without JavaScript every card is in the page and whole (opacity 1)", async ({ browser, baseURL }) => {
  const ctx = await context(browser, baseURL, { javaScriptEnabled: false });
  const page = await ctx.newPage();
  await open(page);
  await cardsShape(page);
  const o = await cardOpacities(page);
  expect(o).toHaveLength(HOME_MODES.length * 4);
  expect(o.every((x) => x === 1)).toBe(true);
  await ctx.close();
});

/** Every chapter's text, at the top of the page, before any scroll: all whole and still. */
async function allWhole(page: Page) {
  for (const m of HOME_MODES) {
    const t = await texts(page, m);
    expect(t.length, m).toBe(8); // h2, short line, description, three paragraphs, the link and the p that holds it
    for (const x of t) {
      expect(x.opacity, `${m} ${x.text}`).toBe(1);
      expect(x.visibility, `${m} ${x.text}`).toBe("visible");
      expect(x.h, `${m} ${x.text}`).toBeGreaterThan(0);
    }
  }
}

async function context(browser: Browser, baseURL: string | undefined, opts: Parameters<Browser["newContext"]>[0]) {
  return browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, ...opts });
}

test("reduced motion: every chapter's text is visible at once, with no fade and no transform", async ({ browser, baseURL }) => {
  const ctx = await context(browser, baseURL, { reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await open(page);
  await allWhole(page);
  for (const m of HOME_MODES) {
    for (const x of await texts(page, m)) {
      expect(x.translate, `${m} ${x.text}`).toBe("none");
      expect(x.transform, `${m} ${x.text}`).toBe("none");
    }
  }
  const animations = await page.evaluate(() => document.getElementById("home-story")!.getAnimations({ subtree: true }).length);
  expect(animations).toBe(0);
  await ctx.close();
});

test("without JavaScript: every chapter is in the page, readable, and its text is visible once scrolled to", async ({ browser, baseURL }) => {
  const ctx = await context(browser, baseURL, { javaScriptEnabled: false });
  const page = await ctx.newPage();
  await open(page);
  await expect(page.locator("article.home-chapter")).toHaveCount(HOME_MODES.length);
  await expect(page.locator(".home-story-pose[data-current]")).toHaveAttribute("data-pose", HOME_MODES[0]);
  for (const m of HOME_MODES) {
    const els = page.locator(`#home-chapter-${m} .home-chapter-body :is(h2, p, a)`);
    for (let i = 0; i < (await els.count()); i++) {
      const el = els.nth(i);
      await el.scrollIntoViewIfNeeded();
      await expect(el).toBeVisible();
      await expect.poll(() => el.evaluate((e) => Number(getComputedStyle(e).opacity)), `${m} #${i}`).toBe(1);
    }
  }
  await ctx.close();
});

test("without JavaScript and with reduced motion: everything is whole without scrolling", async ({ browser, baseURL }) => {
  const ctx = await context(browser, baseURL, { javaScriptEnabled: false, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await open(page);
  await allWhole(page);
  await ctx.close();
});

test("keyboard: Tab reaches each chapter's link in order (then its fan's cards), with a visible ring", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  await page.locator(`#home-chapter-${HOME_MODES[0]}`).evaluate((e) => e.scrollIntoView({ behavior: "instant" }));
  // start just before the story, then Tab through it
  await page.evaluate(() => {
    const b = document.createElement("button");
    b.id = "start-here";
    b.textContent = "start";
    document.getElementById("home-story")!.before(b);
    b.focus();
  });
  for (const m of HOME_MODES) {
    await page.keyboard.press("Tab");
    const focused = page.locator(":focus");
    await expect(focused).toHaveAttribute("data-mode-link", m);
    const outline = await focused.evaluate((e) => getComputedStyle(e).outlineStyle);
    expect(outline).not.toBe("none");
    // then the fan's cards of that chapter, each with a ring
    const fan = await page.locator(`#home-chapter-${m} [data-fan-link]`).count();
    for (let i = 0; i < fan; i++) {
      await page.keyboard.press("Tab");
      await expect(page.locator(":focus")).toHaveAttribute("data-fan-link", "");
      expect(await page.locator(":focus").evaluate((e) => getComputedStyle(e).outlineStyle)).not.toBe("none");
    }
  }
});

test("nothing pins or holds the page: the story has no sticky ancestor and no scroll listener cancels a wheel", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page);
  const pinned = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("#home-story, #home-story .home-chapter, #home-story .home-chapter *")].filter((e) => getComputedStyle(e).position === "sticky").length,
  );
  expect(pinned).toBe(0);
  await centre(page, HOME_MODES[0]);
  const before = await page.evaluate(() => scrollY);
  await page.mouse.move(700, 450);
  await page.mouse.wheel(0, 400);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 300);
});

// Round 2: from 80rem each chapter's end side holds the fan: the mode's newest published pieces as linked cards and a count
// of what the mode holds. Below 80rem there is no fan.
const PUBLISHED = (m: HomeMode) => getPublished({ mode: m }).filter((i) => !i.sample);
type HomeMode = (typeof HOME_MODES)[number];

for (const size of [{ width: 1440, height: 900 }, { width: 1920, height: 1080 }] as const) {
  test.describe(`fan ${size.width}`, () => {
    test.use({ viewport: size });

    test("each chapter has its fan: the newest pieces as links into the mode, and the real count", async ({ page }) => {
      await open(page);
      for (const m of HOME_MODES) {
        await centre(page, m);
        const fan = page.locator(`#home-chapter-${m} .home-fan`);
        await expect(fan).toBeVisible();
        const want = newestItems(m, PUBLISHED(m), FAN_SIZE).map((i) => itemPath(i));
        expect(want.length).toBeGreaterThanOrEqual(4);
        const links = fan.locator("[data-fan-link]");
        await expect(links).toHaveCount(want.length);
        expect(await links.evaluateAll((els) => els.map((e) => e.getAttribute("href")))).toEqual(want);
        for (const l of await links.all()) {
          await expect(l).toBeVisible();
          await expect(l.locator(".home-fan-title")).not.toBeEmpty();
          await expect(l.locator(".home-fan-type")).not.toBeEmpty();
        }
        await expect(fan.locator(".home-fan-total")).toContainText(String(PUBLISHED(m).length));
      }
    });

    test("the composition is centred: character, text and fan side by side, inside the screen, none overlapping", async ({ page }) => {
      await open(page);
      for (const m of HOME_MODES) {
        await centre(page, m);
        const r = await page.evaluate((m) => {
          const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
          const pose = box(`.home-story-pose[data-pose="${m}"]`);
          const body = box(`#home-chapter-${m} .home-chapter-body`);
          const cards = [...document.querySelectorAll(`#home-chapter-${m} .home-fan-card`)].map((c) => c.getBoundingClientRect());
          const fan = { left: Math.min(...cards.map((c) => c.left)), right: Math.max(...cards.map((c) => c.right)) };
          return { pose: [pose.left, pose.right], body: [body.left, body.right], fan: [fan.left, fan.right], w: innerWidth };
        }, m);
        // RTL: the character on the right, then the text, then the fan on the left
        expect(r.pose[0], m).toBeGreaterThanOrEqual(r.body[1]);
        expect(r.body[0], m).toBeGreaterThanOrEqual(r.fan[1]);
        expect(r.fan[0], m).toBeGreaterThan(0);
        expect(r.pose[1], m).toBeLessThan(r.w);
        // centred: the free space on each side differs by less than a tenth of the screen
        expect(Math.abs(r.fan[0] - (r.w - r.pose[1])), m).toBeLessThan(r.w * 0.1);
      }
    });

    test("a card lifts when the pointer is on it", async ({ page }) => {
      await open(page);
      await centre(page, HOME_MODES[0]);
      const card = page.locator(`#home-chapter-${HOME_MODES[0]} .home-fan-card`).last();
      const link = card.locator("a");
      const before = await link.evaluate((e) => getComputedStyle(e).translate);
      await link.hover();
      await expect.poll(() => link.evaluate((e) => getComputedStyle(e).translate)).not.toBe(before);
      await expect.poll(() => card.evaluate((e) => getComputedStyle(e).zIndex)).toBe("20");
    });
  });
}

test("fan: with reduced motion it rests open (the cards are spread, not stacked)", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await open(page);
  const tops = await page.locator(`#home-chapter-${HOME_MODES[1]} .home-fan-card`).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
  for (let i = 1; i < tops.length; i++) expect(tops[i]).toBeGreaterThan(tops[i - 1] + 20);
  await ctx.close();
});

test("fan: absent at 390 (no fan shown, no fan link reachable)", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  for (const m of HOME_MODES) {
    await centre(page, m);
    await expect(page.locator(`#home-chapter-${m} .home-fan`)).toBeHidden();
  }
  expect(await page.locator("[data-fan-link]").evaluateAll((els) => els.filter((e) => e.getClientRects().length > 0).length)).toBe(0);
});

// review (code-review-x, 2026-10-28): the active chapter follows the scroll at portrait, landscape and wide aspect ratios
for (const vp of [{ width: 390, height: 844 }, { width: 844, height: 390 }, { width: 1920, height: 600 }, { width: 1280, height: 1400 }]) {
  test(`the active chapter follows the scroll at ${vp.width}x${vp.height}`, async ({ page }) => {
    await page.setViewportSize(vp);
    await page.goto("/");
    const story = page.locator("#home-story");
    for (const m of [...HOME_MODES, ...[...HOME_MODES].reverse()]) {
      await centre(page, m);
      await expect(story).toHaveAttribute("data-active", m);
    }
  });
}
