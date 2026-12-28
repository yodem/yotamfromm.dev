import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { HERO_MODES, HOME_MODES, RECENT_PER_MODE } from "../../src/components/home/config";
import { newestItems } from "../../src/components/home/sample";
import type { Item } from "../../src/lib/schema";

// r8 H1-H3, r9b H5-H6, 2026-12-23: the home's config, its scroll rules and the page's sections.

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

describe("H1 config", () => {
  it("there is no default mode", () => {
    expect(read("src/components/home/config.ts")).not.toMatch(/HOME_DEFAULT_MODE/);
  });

  it("nothing under components/home cancels a scroll or holds the page: no client script at all in the sections", () => {
    for (const f of ["HomeModes", "HomeHero"]) {
      const src = read(`src/components/home/${f}.tsx`);
      expect(src, f).not.toMatch(/["']wheel["']|ArrowDown|ArrowUp|onWheel|onKeyDown|preventDefault|addEventListener\(["']scroll|["']use client["']/);
    }
  });

  it("the pinned stage, the scroll story and the recent bands are gone, with their styles", () => {
    const css = read("src/styles/home.css");
    expect(css).not.toMatch(/home-stage|home-pick|home-panel|home-story|home-chapter|home-fan|home-recent|sticky|animation-timeline/);
    for (const f of ["HomeStage", "EntryStage", "ModePicker", "doorState", "HomeStory", "StoryScroll", "StoryFan", "RecentPerMode"]) {
      expect(() => read(`src/components/home/${f}.tsx`)).toThrow();
      expect(() => read(`src/components/home/${f}.ts`)).toThrow();
    }
  });

  it("no component lists modes by hand: only config.ts names them", () => {
    for (const f of ["HomeHero", "HomeModes"]) {
      expect(read(`src/components/home/${f}.tsx`), f).not.toMatch(/["']philosopher["'],\s*["']together["']/);
    }
  });
});

describe("H5 hero config", () => {
  it("the hero shows two figures, the philosopher first (the start side); the sections use the three modes", () => {
    expect([...HERO_MODES]).toEqual(["philosopher", "developer"]);
    expect([...HOME_MODES]).toEqual(["philosopher", "together", "developer"]);
  });
});

describe("H2/H3 page", () => {
  it("the home's sections are hero, modes, newsletter, in that order", () => {
    const page = read("src/app/(home)/page.tsx");
    // the hero's and the modes' attributes are set inside their components
    expect(read("src/components/home/HomeHero.tsx")).toContain('data-home-section="hero"');
    expect(read("src/components/home/HomeModes.tsx")).toContain('data-home-section="modes"');
    expect([...page.matchAll(/data-home-section="(\w+)"/g)].map((m) => m[1])).toEqual(["newsletter"]);
    expect(page.indexOf("<HomeHero")).toBeLessThan(page.indexOf("<HomeModes"));
    expect(page.indexOf("<HomeModes")).toBeLessThan(page.indexOf('data-home-section="newsletter"'));
  });

  it("the home's stylesheet does not restyle the hero (.home-hero is hero.css's)", () => {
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

  it("each mode's DOM order is heading, short line, description, link, then the pieces; the verse lives in the hero", () => {
    expect(read("src/app/(home)/page.tsx")).not.toContain("HeroQuote");
    const src = read("src/components/home/HomeModes.tsx");
    const at = ["home-mode-title", "home-mode-short", "home-mode-lead", "home-mode-link", "home-mode-cards"].map((c) => src.indexOf(`className="${c}"`));
    expect(at.every((x) => x > 0)).toBe(true);
    expect(at).toEqual([...at].sort((x, y) => x - y));
  });

  it("each mode contributes its 3 newest real items", () => {
    expect(RECENT_PER_MODE).toBe(3);
    const mk = (n: number): Item => ({ mode: "developer", type: "post", slug: `s${n}`, sample: false, status: "published", publishedAt: `2026-01-0${n}`, title: "t", category: "c" }) as Item;
    expect(newestItems("developer", [5, 4, 3, 2, 1].map(mk))).toHaveLength(3);
  });
});

describe("one card design", () => {
  // the rule bodies that dress a card or its cover, comments out
  const css = read("src/styles/cards.css").replace(/\/\*[\s\S]*?\*\//g, "");
  it("no card has a coloured stripe or edge, in any look (R-AP-21)", () => {
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, sel]) => /\.card(?![-\w])/.test(sel));
    expect(rules.length).toBeGreaterThan(3);
    for (const [, sel, body] of rules) {
      expect(body, sel).not.toMatch(/border-(block|inline|top|left|right)[-\w]*\s*:|linear-gradient/);
    }
    expect(css).not.toMatch(/\.card\[data-look="\w+"\]::(before|after)/);
  });
  it("the home uses the same card as the listings", () => {
    expect(read("src/components/home/HomeModes.tsx")).toMatch(/import Card, \{ itemCard \} from "@\/components\/ui\/Card"/);
  });
});
