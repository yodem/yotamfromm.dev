// r12: the hero's moving layers. Their boxes (src/styles/hero-motion-boxes.css) are generated from the measured spots
// (src/components/home/hero-spots.json) by scripts/images/hero-spots.mjs; this keeps the three in step with HomeHero.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BANDS, DEFAULT_POSE } from "../../src/components/home/hero-bands";
import { EYES, HEADS, MOTES, SPARKS } from "../../src/components/home/hero-motion";
import { CHARACTER } from "../../src/components/guide/character-manifest";
import * as spotsModule from "../../scripts/images/hero-spots.mjs";

const web = path.resolve(__dirname, "../..");
const read = (f: string) => readFileSync(path.join(web, f), "utf8");
const spots = JSON.parse(read("src/components/home/hero-spots.json"));

describe("hero motion boxes", () => {
  it("the CSS is what the generator makes from the JSON (re-run hero-spots.mjs --css after editing)", () => {
    expect(read("src/styles/hero-motion-boxes.css")).toBe(spotsModule.motionCss(spots));
  });
  it("every band's picture has its spots: four eyes, the lamp, the panels, the tips", () => {
    for (const pose of [DEFAULT_POSE, ...BANDS.map(([p]) => p)]) {
      const s = spots[pose];
      expect(s, pose).toBeTruthy();
      expect(s.eyes).toHaveLength(EYES.length);
      expect(s.lamp.x).toBeGreaterThan(s.eyes[3].x1);
      expect(s.panels.x1).toBeLessThanOrEqual(s.eyes[0].x0);
    }
  });
  it("the counts match the layers HomeHero renders", () => {
    expect(spotsModule.MOTES).toBe(MOTES.length);
    expect(spotsModule.SPARKS).toBe(SPARKS.length);
  });
  it("each band's anchor matches hero.css's object-position for it", () => {
    const css = read("src/styles/hero.css");
    expect(css).toContain(`(min-aspect-ratio: 5/3) { .home-hero-img { object-position: 50% ${spotsModule.ANCHOR["hero-pano"] * 100}%; } }`);
    const short = BANDS.find(([p]) => p === "hero-pano-short")![1];
    expect(css).toContain(`@media ${short} { .home-hero-img { object-position: 50% ${spotsModule.ANCHOR["hero-pano-short"] * 100}%; } }`);
  });
  it("the layers are decoration that stays still with reduced motion", () => {
    const hero = read("src/components/home/HomeHero.tsx");
    expect(hero).toMatch(/className="hm-stage" aria-hidden="true"/);
    const motion = read("src/styles/hero-motion.css");
    expect(motion.indexOf("@media (prefers-reduced-motion: no-preference)")).toBeLessThan(motion.indexOf("animation:"));
  });
  it("r12 round 2: each head's crop is the band's own picture, starts no higher than the headline's cap and moves only sideways and down", () => {
    const css = read("src/styles/hero-motion-boxes.css");
    for (const pose of [DEFAULT_POSE, ...BANDS.map(([p]) => p)]) {
      const s = spots[pose];
      const ar = Math.round((s.size.width / s.size.height) * 10000) / 10000;
      const hs = spotsModule.heads(s, ar);
      expect(hs).toHaveLength(HEADS.length);
      for (const d of hs) {
        expect(d.y0, pose).toBeGreaterThanOrEqual(s.tip - 0.0041);
        expect(d.x0).toBeGreaterThanOrEqual(0);
        expect(d.x1).toBeLessThanOrEqual(1);
      }
      // the crop reads the band picture from the variable HomeHero sets from the manifest (no file named in CSS)
      expect(css).toContain(`var(--hero-pic-${pose})`);
      expect(css).toContain(`@keyframes hm-head-${pose}-0`);
    }
    // never up: every vertical offset in the keyframes is + (down) or none
    for (const m of css.matchAll(/translate: (calc\([^)]*\)|[^ ;]+) ([^;}]+)[;}]/g)) expect(m[2].trim()).not.toMatch(/^-|\* -1/);
  });
  it("r14 (reader): the robot blinks within 2s of load and every 5s; the other character every 7s, out of step", () => {
    expect(read("src/styles/tokens.css")).toMatch(/--dur-loop-blink: 5s;/);
    const motion = read("src/styles/hero-motion.css");
    expect(motion).toMatch(/\.hm-eye \{[^}]*animation-duration: var\(--dur-loop-blink\),/);
    expect(motion).toMatch(/\.hm-eye-2, \.hm-eye-3 \{[^}]*animation-duration: calc\(var\(--dur-loop-blink\) \* 1\.4\),/);
    // the blink keyframe closes the lid at 96.5%; a delay of -d * f puts the first blink at (0.965 - f) * d seconds
    const f = Number(motion.match(/\.hm-eye \{[^}]*animation-delay: calc\(var\(--dur-loop-blink\) \* -([0-9.]+)\)/)?.[1]);
    expect((0.965 - f) * 5).toBeLessThan(2);
    expect((0.965 - f) * 5).toBeGreaterThan(0.5);
  });
});
