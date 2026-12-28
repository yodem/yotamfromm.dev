#!/usr/bin/env node
// Where the hero's moving parts go on each band's picture (r12): the lamp, the developer's floating panels and the four eyes
// on the two visors, measured from the pixels (no hand-made boxes), plus the antenna tips (hero-tips.mjs) as the line no
// moving part may rise above. Writes the numbers to src/components/home/hero-spots.json and, from them, the layer boxes to
// src/styles/hero-motion-boxes.css (one block per band, under HomeHero's media queries from hero-bands.ts).
// r12 (round 2): each character's head (its round dome, from its eyes, and its antenna, from its own amber tip) as a crop of
// the band's picture that sways and bobs a little; and the cap on the headline block, so it ends above the antenna tips.
// Re-run after making or changing a hero picture. The crops read each band's picture from var(--hero-pic-<pose>), which
// HomeHero sets from the character manifest, so a regenerated picture (a new content hash) needs no change here.
//
//   node web/scripts/images/hero-spots.mjs           measure every band's picture, write both files
//   node web/scripts/images/hero-spots.mjs --css     rewrite the CSS from the JSON only (no measuring)
//
// All positions are shares (0-1) of the picture's width and height.
// exit 0: written   exit 1: a part was not found in a picture   exit 2: a picture is missing
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BANDS, DEFAULT_POSE } from "../../src/components/home/hero-bands.ts";
import { CHARACTER } from "../../src/components/guide/character-manifest.ts";
import { firstAmberRow } from "./hero-tips.mjs";

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DIR = path.join(WEB, "public", "media", "character");
export const JSON_PATH = path.join(WEB, "src", "components", "home", "hero-spots.json");
export const CSS_PATH = path.join(WEB, "src", "styles", "hero-motion-boxes.css");
/** each band's object-position height (hero.css): 100% by default, 75% for hero-pano, 85% for hero-pano-short */
export const ANCHOR = { "hero-pano": 0.75, "hero-pano-short": 0.85 };
export const MOTES = 8;
export const SPARKS = 6;
const r4 = (n) => Math.round(n * 10000) / 10000;

const teal = (r, g, b) => g > 150 && b > 120 && r < 130 && g - r > 70;
const lampLit = (r, g, b) => r > 245 && g > 228;
const dark = (r, g, b) => Math.max(r, g, b) < 55;
const amber = (r, g, b) => r > 200 && g > 130 && g < 200 && b < 110 && r - b > 120; // hero-tips.mjs's antenna light

/** connected components (4-neighbour) of a mask: [{ n, x0, y0, x1, y1, sx, sy }] */
function components(mask, w, h) {
  const seen = new Uint8Array(w * h);
  const out = [];
  const stack = [];
  for (let s = 0; s < w * h; s += 1) {
    if (!mask[s] || seen[s]) continue;
    const c = { n: 0, x0: w, y0: h, x1: 0, y1: 0, sx: 0, sy: 0 };
    seen[s] = 1;
    stack.push(s);
    while (stack.length) {
      const i = stack.pop();
      const x = i % w, y = (i - x) / w;
      c.n += 1; c.sx += x; c.sy += y;
      if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
        if (j >= 0 && mask[j] && !seen[j]) { seen[j] = 1; stack.push(j); }
      }
    }
    out.push(c);
  }
  return out;
}

/** @param {Buffer} data @param {{ width: number, height: number, channels: number }} info */
export function measure(data, { width: w, height: h, channels }) {
  const px = (i) => [data[i * channels], data[i * channels + 1], data[i * channels + 2]];
  const tealMask = new Uint8Array(w * h), litMask = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i += 1) {
    const [r, g, b] = px(i);
    tealMask[i] = teal(r, g, b) ? 1 : 0;
    litMask[i] = lampLit(r, g, b) ? 1 : 0;
  }
  // the eyes: the four largest solid, round teal blobs (panel lines and circuit traces are thin, so they fill little of their box)
  const minEye = (w * h) / 40000;
  const eyes = components(tealMask, w, h)
    .filter((c) => {
      const bw = c.x1 - c.x0 + 1, bh = c.y1 - c.y0 + 1;
      return c.n >= minEye && c.n / (bw * bh) > 0.55 && bw / bh > 0.4 && bw / bh < 1.6;
    })
    .sort((a, b) => b.n - a.n)
    .slice(0, 4)
    .sort((a, b) => a.x0 - b.x0);
  if (eyes.length < 4) throw new Error(`found ${eyes.length} eyes, not 4`);
  // the lamp: the largest lit, warm patch right of the philosopher's eyes
  // (clear of the philosopher's cream head, which reaches about one visor's width past the right eye)
  const right = eyes[3].x1 + (eyes[3].x1 - eyes[2].x0) * 0.8;
  const lamp = components(litMask, w, h).filter((c) => c.x0 > right).sort((a, b) => b.n - a.n)[0];
  if (!lamp) throw new Error("no lamp light found");
  // the panels: cells left of the developer's eyes, no lower than a little under them (the laptop is lower), that hold
  // dark ground and teal lines together
  const cell = Math.max(4, Math.round(w / 100));
  const low = Math.max(eyes[0].y1, eyes[1].y1) + h * 0.05;
  let p = null;
  for (let cy = 0; cy + cell <= low; cy += cell) {
    for (let cx = 0; cx + cell <= eyes[0].x0 - cell; cx += cell) {
      let t = 0, d = 0;
      for (let y = cy; y < cy + cell; y += 1) for (let x = cx; x < cx + cell; x += 1) {
        const i = y * w + x;
        if (tealMask[i]) t += 1; else if (dark(...px(i))) d += 1;
      }
      if (t >= cell * cell * 0.03 && d >= cell * cell * 0.3) {
        p = p ?? { x0: cx, y0: cy, x1: cx + cell, y1: cy + cell };
        p.x0 = Math.min(p.x0, cx); p.y0 = Math.min(p.y0, cy); p.x1 = Math.max(p.x1, cx + cell); p.y1 = Math.max(p.y1, cy + cell);
      }
    }
  }
  if (!p) throw new Error("no terminal panels found");
  const tip = firstAmberRow(data, { width: w, height: h, channels });
  // each character's head: its antenna light (the first amber row above its eyes, near them; with the tips' amber or a
  // duller one, whichever is higher, since a light in shade is duller and the gold ring under it can pass the tips' test) and its visor's edges on the eyes' row: outward from each outer eye, the
  // visor's dark band ends where a few pixels of dome (or of the wall, where the dome's rim is thin) begin
  const visor = (r, g, b) => Math.max(r, g, b) < 45;
  const dull = (r, g, b) => r > 170 && r > g && g > 100 && g < 200 && b < 100 && r - b > 105;
  const heads = [0, 1].map((c) => {
    const a = eyes[2 * c], b = eyes[2 * c + 1];
    const span = b.x1 - a.x0, xa = Math.max(0, Math.round(a.x0 - span * 0.6)), xb = Math.min(w - 1, Math.round(b.x1 + span * 0.6));
    const light = (test, need) => {
      for (let y = Math.max(0, tip - Math.round(h * 0.02)); y < Math.min(a.y0, b.y0); y += 1) {
        let n = 0;
        for (let x = xa; x <= xb; x += 1) if (test(...px(y * w + x))) n += 1;
        if (n < need) continue;
        const band = [];
        for (let yy = y; yy < y + Math.max(3, Math.round(h * 0.006)); yy += 1) for (let x = xa; x <= xb; x += 1) if (test(...px(yy * w + x))) band.push(x);
        return { tip: y, x: band.reduce((s2, v) => s2 + v, 0) / band.length };
      }
      return null;
    };
    const found = [light(amber, 4), light(dull, 3)].filter(Boolean).sort((p, q) => p.tip - q.tip);
    const antenna = found[0];
    if (!antenna) throw new Error(`no antenna light found for character ${c}`);
    const eyeH = (a.y1 - a.y0 + b.y1 - b.y0) / 2, cy = (a.y0 + a.y1 + b.y0 + b.y1) / 4;
    const edge = (from, dir) => {
      const found = [];
      for (const y of [cy - eyeH * 0.15, cy, cy + eyeH * 0.15].map(Math.round)) {
        let inVisor = false, run = 0, last = null;
        for (let x = from, k = 0; k < span && x > 0 && x < w - 1; k += 1, x += dir) {
          const d = visor(...px(y * w + x));
          if (d) { inVisor = true; run = 0; last = x; }
          else if (inVisor && (run += 1) >= 3) break;
        }
        if (last !== null) found.push(last);
      }
      found.sort((p, q) => p - q);
      if (!found.length) throw new Error(`no visor edge found for character ${c}`);
      return found[Math.floor(found.length / 2)];
    };
    return { tip: r4(antenna.tip / h), ax: r4(antenna.x / w), x0: r4(edge(a.x0, -1) / w), x1: r4((edge(b.x1 - 1, 1) + 1) / w) };
  });
  return {
    tip: r4(tip / h),
    heads,
    lamp: { x: r4(lamp.sx / lamp.n / w), y: r4(lamp.sy / lamp.n / h) },
    panels: { x0: r4(p.x0 / w), y0: r4(p.y0 / h), x1: r4(p.x1 / w), y1: r4(p.y1 / h) },
    eyes: eyes.map((c) => ({ x0: r4(c.x0 / w), y0: r4(c.y0 / h), x1: r4((c.x1 + 1) / w), y1: r4((c.y1 + 1) / h) })),
  };
}

const pct = (n) => `${r4(n * 100)}%`;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
/** a fixed spread of points in a unit square (no randomness: the CSS is stable between runs) */
const SPREAD = [[0.2, 0.7], [0.75, 0.35], [0.45, 0.9], [0.9, 0.8], [0.1, 0.25], [0.6, 0.6], [0.35, 0.45], [0.8, 0.05]];

/** the CSS for one band: the stage (the picture's own box under its cover fit and anchor) and every layer on it */
export function bandCss(pose, s, { width, height }) {
  const ar = r4(width / height);
  const py = ANCHOR[pose] ?? 1;
  const W = `max(100cqi, calc(100cqb * ${ar}))`, H = `max(100cqb, calc(100cqi / ${ar}))`;
  const out = [
    `.hm-stage { inline-size: ${W}; block-size: ${H}; left: calc((100cqi - ${W}) / 2); top: calc((100cqb - ${H}) * ${py}); }`,
  ];
  // nothing rises above the antenna tips (the headline ends above them): a margin of 4% of the height
  const floor = s.tip + 0.04;
  // the lamp's glow: a disc round the lamp light, its top kept under the floor
  // and its sides inside the middle 92% of the width (a phone or a near-square window crops the picture's sides)
  const glowR = Math.max(0.02, Math.min(0.09, s.lamp.y - floor, (0.96 - s.lamp.x) * ar, (s.lamp.x - 0.04) * ar));
  out.push(`.hm-lamp { left: ${pct(s.lamp.x - glowR / ar)}; top: ${pct(s.lamp.y - glowR)}; inline-size: ${pct((2 * glowR) / ar)}; block-size: ${pct(2 * glowR)}; }`);
  // dust in the lamp's light: below and beside the lamp, each rising 12 of its own sizes (0.4% of the width) as it drifts
  const rise = 0.004 * 12 * ar;
  const top = Math.max(floor + rise, s.lamp.y - 0.02), bottom = Math.max(top + 0.02, Math.min(s.lamp.y + 0.18, s.eyes[3].y1 + 0.12));
  const lx0 = clamp(s.lamp.x - 0.12 / ar, s.eyes[3].x1, 0.92), lx1 = clamp(s.lamp.x + 0.06 / ar, lx0 + 0.02, 0.94);
  for (let i = 0; i < MOTES; i += 1) {
    const [u, v] = SPREAD[i % SPREAD.length];
    out.push(`.hm-mote-${i} { left: ${pct(lx0 + u * (lx1 - lx0))}; top: ${pct(top + v * (bottom - top))}; --i: ${i}; }`);
  }
  // sparks round the developer's panels, never above the floor
  const py0 = Math.max(floor, s.panels.y0), py1 = Math.max(py0 + 0.02, s.panels.y1 + 0.03);
  const px0 = Math.max(0.06, s.panels.x0 - 0.02), px1 = Math.min(s.eyes[0].x0, s.panels.x1 + 0.03);
  for (let i = 0; i < SPARKS; i += 1) {
    const [u, v] = SPREAD[(i + 3) % SPREAD.length];
    out.push(`.hm-spark-${i} { left: ${pct(px0 + u * (px1 - px0))}; top: ${pct(py0 + v * (py1 - py0))}; --i: ${i}; }`);
  }
  // the blink: a dark lid over each eye, a little larger than the eye
  s.eyes.forEach((e, i) => {
    const mx = (e.x1 - e.x0) * 0.15, my = (e.y1 - e.y0) * 0.15;
    out.push(`.hm-eye-${i} { left: ${pct(e.x0 - mx)}; top: ${pct(e.y0 - my)}; inline-size: ${pct(e.x1 - e.x0 + 2 * mx)}; block-size: ${pct(e.y1 - e.y0 + 2 * my)}; }`);
  });
  // r12: each head sways and bobs: a crop of the same picture (its background is the band's picture at the stage's size,
  // so it lines up with the picture under it), whose picture moves a little inside its still box; the eyes' lids move with it
  heads(s, ar).forEach((d, c) => {
    const k = `${pose}-${c}`;
    const at = (p, size) => (size >= 1 ? 0 : (p / (1 - size)) * 100);
    const bx = r4(at(d.x0, d.x1 - d.x0)), by = r4(at(d.y0, d.y1 - d.y0));
    const sx = r4(100 / (d.x1 - d.x0)), sy = r4(100 / (d.y1 - d.y0));
    // the antenna strip, as a mask layer: its size and place in shares of the box
    const sw = (d.ax1 - d.ax0) / (d.x1 - d.x0), sh = (d.ay1 - d.y0) / (d.y1 - d.y0), sl = (d.ax0 - d.x0) / (d.x1 - d.x0);
    out.push(
      `.hm-head-${c} { left: ${pct(d.x0)}; top: ${pct(d.y0)}; inline-size: ${pct(d.x1 - d.x0)}; block-size: ${pct(d.y1 - d.y0)}; ` +
        `background-image: var(--hero-pic-${pose}); background-size: ${sx}% ${sy}%; background-position: ${bx}% ${by}%; ` +
        `mask-image: radial-gradient(${pct(d.rx / (d.x1 - d.x0))} ${pct(d.ry / (d.y1 - d.y0))} at ${pct((d.cx - d.x0) / (d.x1 - d.x0))} ${pct((d.cy - d.y0) / (d.y1 - d.y0))}, var(--term-bg) ${CORE * 100}%, transparent), linear-gradient(to right, transparent, var(--term-bg) 20%, var(--term-bg) 80%, transparent); ` +
        `mask-size: 100% 100%, ${pct(sw)} ${pct(sh)}; mask-position: 0 0, ${r4(at(sl, sw))}% 0; animation-name: hm-head-${k}; }`,
      `.hm-eye-${2 * c}, .hm-eye-${2 * c + 1} { animation-name: hm-blink, hm-lid-${k}; }`,
    );
  });
  return out;
}

/** the antenna light's dark rim above its first amber row, as a share of the picture's height: the head's crop starts
 * above it (so the whole light moves) and the headline's cap does too */
const RIM = 0.004;
/** the share of the dome's radius inside which the head's crop is opaque; it fades out over the rest */
const CORE = 0.88;
/** how far a head moves, as a share of its eyes' span: sideways and down (never up: nothing rises toward the headline) */
const SWAY = 0.018, BOB = 0.014;

/**
 * Each character's head on a band's picture, in shares of its width (x) and height (y). The dome is round, from the
 * measured visor (x0-x1 in the JSON), centred on the eyes' row; the antenna is a strip round its light, from the light's top row down into
 * the dome. The box is the two together; its top is the light's top row, never above the tips line.
 */
export function heads(s, ar) {
  return [0, 1].map((c) => {
    const a = s.eyes[2 * c], b = s.eyes[2 * c + 1], t = s.heads[c];
    const span = b.x1 - a.x0, cy = (a.y0 + a.y1 + b.y0 + b.y1) / 4;
    // the dome is round, about 1.5 visors wide, its middle a little outward of the visor's (the two look at each other)
    const vw = t.x1 - t.x0, cx = (t.x0 + t.x1) / 2 + (c === 0 ? -1 : 1) * 0.12 * vw;
    const rx = (0.78 * vw) / CORE, ry = rx * ar; // a circle on the picture, the dome inside its opaque core
    const ax0 = t.ax - 0.45 * span, ax1 = t.ax + 0.45 * span, ay1 = cy - 0.7 * ry;
    const x0 = Math.max(0, Math.min(cx - rx, ax0)), x1 = Math.min(1, Math.max(cx + rx, ax1));
    // never above the antenna tips line (the headline's cap): a light found a row higher than the tips' still starts there
    return { x0, x1, y0: Math.max(t.tip, s.tip) - RIM, y1: Math.min(1, cy + ry), cx, cy, rx, ry, ax0, ax1, ay1, span };
  });
}

/** the band's picture, as the page serves it (the character manifest's src, with its content hash) */
const src = (pose) => {
  const img = CHARACTER[pose];
  if (!img) throw new Error(`${pose}: not in the character manifest`);
  return img.src;
};

/** the keyframes of each band's two heads and their lids: sway right and down, back, left and down, back */
export function headKeyframes(pose, s) {
  const { width, height } = s.size;
  const ar = r4(width / height);
  return heads(s, ar).flatMap((d, c) => {
    const k = `${pose}-${c}`;
    const at = (p, size) => r4(size >= 1 ? 0 : (p / (1 - size)) * 100);
    const bx = at(d.x0, d.x1 - d.x0), by = at(d.y0, d.y1 - d.y0);
    // the stage (.hm-stage, a size container) is the picture: cqi is a hundredth of the picture's width on screen
    const dx = `${r4(SWAY * d.span * 100)}cqi`, dy = `${r4(BOB * d.span * 100)}cqi`;
    return [
      `@keyframes hm-head-${k} { 0%, 50%, 100% { background-position: ${bx}% ${by}%; } 25% { background-position: calc(${bx}% + ${dx}) calc(${by}% + ${dy}); } 75% { background-position: calc(${bx}% - ${dx}) calc(${by}% + ${dy}); } }`,
      `@keyframes hm-lid-${k} { 0%, 50%, 100% { translate: 0 0; } 25% { translate: ${dx} ${dy}; } 75% { translate: calc(${dx} * -1) ${dy}; } }`,
    ];
  });
}

/**
 * The headline block's cap on a band (r12, round 2: the text sits lower): its bottom never passes the antenna tips. The
 * hero is a size container (hero.css), so 100cqi by 100cqb is the hero and the picture's cover box is computed as for
 * .hm-stage; the block's spacer (hero.css) gives way first.
 */
export function textCap(pose, s) {
  const { width, height } = s.size;
  const ar = r4(width / height);
  const py = ANCHOR[pose] ?? 1;
  const H = `max(100cqb, calc(100cqi / ${ar}))`;
  return `.home-hero-text { max-block-size: calc((100cqb - ${H}) * ${py} + ${H} * ${r4(s.tip - RIM)} - var(--hair)); }`;
}

/** the whole CSS file: the default band first, then the bands from last to first, so the first matching band wins as in <picture> */
export function motionCss(spots) {
  const lines = [
    "/* GENERATED by scripts/images/hero-spots.mjs from src/components/home/hero-spots.json. Do not edit.",
    "   The boxes of the hero's moving parts (hero-motion.css) on each band's picture: .hm-stage is the picture's own box under",
    "   its cover fit and anchor (hero.css), every layer is placed on it in shares of the picture, so it stays on its part at",
    "   any screen size. Physical left/top: they are coordinates on the picture, which does not mirror with the page.",
    "   Also per band: each head's crop and its sway (heads()), and the headline block's cap above the antenna tips. */",
  ];
  const block = (pose, media) => {
    const s = spots[pose];
    if (!s) return;
    const css = [...bandCss(pose, s, s.size), textCap(pose, s)];
    if (!media) lines.push(...css);
    else lines.push(`@media ${media} {`, ...css.map((l) => `  ${l}`), "}");
  };
  block(DEFAULT_POSE);
  for (const [pose, media] of [...BANDS].reverse()) block(pose, media);
  for (const pose of [DEFAULT_POSE, ...BANDS.map(([p]) => p)]) if (spots[pose]) lines.push(...headKeyframes(pose, spots[pose]));
  return lines.join("\n") + "\n";
}

async function main() {
  const cssOnly = process.argv.includes("--css");
  let spots;
  if (cssOnly) spots = JSON.parse(await readFile(JSON_PATH, "utf8"));
  else {
    spots = {};
    const sharp = (await import("sharp")).default;
    for (const pose of [DEFAULT_POSE, ...BANDS.map(([p]) => p)]) {
      let raw;
      try {
        raw = await sharp(path.join(DIR, `${pose}.webp`)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      } catch (e) {
        console.error(`${pose}: ${e instanceof Error ? e.message : e}`);
        process.exit(2);
      }
      try {
        spots[pose] = { size: { width: raw.info.width, height: raw.info.height }, ...measure(raw.data, raw.info) };
      } catch (e) {
        console.error(`${pose}: ${e instanceof Error ? e.message : e}`);
        process.exit(1);
      }
      const s = spots[pose];
      console.log(`${pose}\ttip ${s.tip}\theads ${s.heads.map((d) => `${d.x0}-${d.x1} ax ${d.ax},${d.tip}`).join(" ")}\tlamp ${s.lamp.x},${s.lamp.y}\tpanels ${s.panels.x0}-${s.panels.x1},${s.panels.y0}-${s.panels.y1}\teyes ${s.eyes.map((e) => `${e.x0},${e.y0}`).join(" ")}`);
    }
    await writeFile(JSON_PATH, JSON.stringify(spots, null, 2) + "\n");
  }
  await writeFile(CSS_PATH, motionCss(spots));
  console.log(`wrote ${path.relative(WEB, CSS_PATH)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
