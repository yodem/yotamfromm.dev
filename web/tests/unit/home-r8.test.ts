import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HERO_MODES, HOME_MODES, RECENT_PER_MODE } from "../../src/components/home/config";
import { newestItems } from "../../src/components/home/sample";
import type { Item } from "../../src/lib/schema";

// r8 H1-H3, r9b H5-H6, 2026-10-28 story: the home's config, the story's scroll rules and the page's sections.

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

describe("H1 config", () => {
  it("there is no default mode: the story starts at the first mode of the config", () => {
    expect(read("src/components/home/config.ts")).not.toMatch(/HOME_DEFAULT_MODE/);
    expect(read("src/components/home/HomeStory.tsx")).toMatch(/const first = HOME_MODES\[0\]/);
  });

  it("nothing under components/home cancels a scroll or holds the page: no wheel listener, no preventDefault, no scroll listener", () => {
    for (const f of ["HomeStory", "StoryScroll", "StoryFan", "ModeHero", "RecentPerMode", "HomeHero"]) {
      const src = read(`src/components/home/${f}.tsx`);
      expect(src, f).not.toMatch(/["']wheel["']|ArrowDown|ArrowUp|onWheel|onKeyDown|preventDefault|addEventListener\(["']scroll/);
    }
    expect(read("src/components/home/StoryScroll.tsx")).toMatch(/new IntersectionObserver/);
  });

  it("the pinned stage is gone: no sticky stage section, no stage scripts", () => {
    const css = read("src/styles/home.css");
    expect(css).not.toMatch(/home-stage|home-pick|home-panel/);
    for (const f of ["HomeStage", "EntryStage", "ModePicker", "doorState"]) {
      expect(() => read(`src/components/home/${f}.tsx`)).toThrow();
      expect(() => read(`src/components/home/${f}.ts`)).toThrow();
    }
  });

  it("only the fan's motion is CSS scroll-driven, behind @supports and no-preference; the cards are static (r14)", () => {
    const css = read("src/styles/home.css");
    expect(css).toMatch(/@supports \(animation-timeline: view\(\)\) \{\s*@media \(prefers-reduced-motion: no-preference\) \{\s*(?:\/\*[^*]*\*\/\s*)?\.home-fan-cards \{[^}]*animation-timeline: view\(\)/);
    expect(css.match(/animation-timeline: view\(\)/g), "the @supports test and the fan rule").toHaveLength(2);
    expect(css).not.toMatch(/home-story-reveal|--stage-r|data-in/);
    expect(read("src/components/home/HomeStory.tsx")).not.toContain("home-story-reveal");
  });

  it("no component lists modes by hand: only config.ts names them", () => {
    for (const f of ["HomeHero", "HomeStory", "StoryScroll", "StoryFan", "ModeHero", "RecentPerMode"]) {
      expect(read(`src/components/home/${f}.tsx`), f).not.toMatch(/["']philosopher["'],\s*["']together["']/);
    }
  });
});

describe("H5 hero config", () => {
  it("the hero shows two figures, the philosopher first (the start side); the stage and recent use the three modes", () => {
    expect([...HERO_MODES]).toEqual(["philosopher", "developer"]);
    expect([...HOME_MODES]).toEqual(["philosopher", "together", "developer"]);
  });
});

describe("H2/H3 page", () => {
  it("the home's sections are hero, story, recent, newsletter, in that order", () => {
    const page = read("src/app/(home)/page.tsx");
    const order = [...page.matchAll(/data-home-section="(\w+)"/g)].map((m) => m[1]);
    // the hero's and the stage's attributes are set inside their components
    expect(read("src/components/home/HomeHero.tsx")).toContain('data-home-section="hero"');
    expect(read("src/components/home/StoryScroll.tsx")).toContain('data-home-section="story"');
    expect(order).toEqual(["recent", "newsletter"]);
    expect(page.indexOf("<HomeHero")).toBeLessThan(page.indexOf("<HomeStory"));
    expect(page.indexOf("<HomeStory")).toBeLessThan(page.indexOf('data-home-section="recent"'));
  });

  it("the story's class does not collide with the hero's (.home-hero)", () => {
    expect(read("src/components/home/StoryScroll.tsx")).toContain('className="home-story"');
    expect(read("src/styles/home.css")).not.toMatch(/\.home-hero(?![-\w])/);
  });

  it("the hero is the headline (the h1, r12: no name line), the line and one image from the manifest; no link, button or scroll-on key", () => {
    const hero = read("src/components/home/HomeHero.tsx");
    expect(hero).not.toContain("home-hero-name");
    expect(hero).toMatch(/<h1 id="home-title" className="home-hero-line">/);
    const at = ["home-hero-line", "home-hero-sub", "home-hero-frame"].map((c) => hero.indexOf(c));
    expect(at).toEqual([...at].sort((x, y) => x - y));
    expect(read("src/components/home/hero-bands.ts")).toContain('"hero-xl"');
    expect(hero).not.toMatch(/<a[\s>]|<button|href=|heroOn/);
    expect(read("messages/he.json")).not.toContain("heroOn");
  });

  it("each chapter's DOM order is heading, short line, description, three paragraphs, link; the verse lives in the hero", () => {
    const page = read("src/app/(home)/page.tsx");
    expect(page).not.toContain("HeroQuote");
    const story = read("src/components/home/HomeStory.tsx");
    const at = ["home-chapter-card", "home-chapter-title", "home-chapter-short", "home-chapter-lead", "home-more-card", "home-chapter-para", "home-chapter-link"].map((c) => story.indexOf(c));
    expect(at).toEqual([...at].sort((x, y) => x - y));
  });

  it("each mode contributes its 3 newest real items", () => {
    expect(RECENT_PER_MODE).toBe(3);
    const mk = (n: number): Item => ({ mode: "developer", type: "post", slug: `s${n}`, sample: false, status: "published", publishedAt: `2026-01-0${n}`, title: "t", category: "c" }) as Item;
    expect(newestItems("developer", [5, 4, 3, 2, 1].map(mk))).toHaveLength(3);
  });
});
