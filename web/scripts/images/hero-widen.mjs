#!/usr/bin/env node
// Widen a hero picture's frame without new generation (r11): image generation will not place the characters low in a very
// wide frame, so this shrinks the scene and sets it, edges faded, into a ground made from the picture itself: its top band
// of empty wall (real grain and the same blue-to-sepia blend) tiled upward, and the desk carried on sideways from the
// scene's own edge columns (wood grain runs across, so a sideways stretch reads as more desk). The characters are untouched
// pixels of the source.
//
//   node web/scripts/images/hero-widen.mjs <source.webp> <target pose> <scale 0-1> <wall rows> <desk row>
//   wall rows: how many rows at the top of the source are empty wall; desk row: the source's desk-top row at its edges.
//
// hero-pano (wide desktops, r12: the scene as large as hero-xl's) and hero-pano-short (short wide screens, a phone held
// sideways: the scene small and low) are made this way from the generated scene kept in content/images:
//   node web/scripts/images/hero-widen.mjs content/images/hero-pano-scene.webp hero-pano SCALE 220 790
//   node web/scripts/images/hero-widen.mjs content/images/hero-pano-scene.webp hero-pano-short 0.6 220 790
//
// exit 0: written   exit 2: usage or input error
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../public/media/character");
const USAGE = "usage: hero-widen.mjs <source.webp> <target pose> <scale 0-1> <wall rows> <desk row>";
const fail = (msg) => {
  console.error(`error: ${msg}\n${USAGE}`);
  process.exit(2);
};
const [src, dst, k, wallArg, deskArg] = process.argv.slice(2);
const scale = Number(k), WALL = Number(wallArg), DESK = Number(deskArg);
if (!src || !dst || !/^hero-[a-z]+(-[a-z]+)*$/.test(dst)) fail("a source file and a hero-* target pose");
if (!(scale > 0 && scale < 1)) fail("scale is between 0 and 1");
if (!Number.isInteger(WALL) || !Number.isInteger(DESK) || WALL < 10 || DESK <= WALL) fail("wall rows and desk row are integers, 10 <= wall < desk");
let input;
try {
  input = await sharp(src).removeAlpha().toBuffer();
} catch (e) {
  fail(`cannot read ${src}: ${e instanceof Error ? e.message : e}`);
}
const { width: W, height: H } = await sharp(input).metadata();
if (DESK >= H || WALL >= H) fail(`rows must be inside the picture's ${H}px height`);
if (Math.round(W * scale) < 2 * 24 || Math.round((H - DESK) * scale) < 1) fail("scale too small for the edge strips or the desk");
const w = Math.round(W * scale), h = Math.round(H * scale);
const left = Math.round((W - w) / 2), top = H - h;
const FADE = Math.round(w * 0.2);

// the wall: the empty top band, tiled upward with every other copy flipped so the joins meet themselves
const band = await sharp(input).extract({ left: 0, top: 0, width: W, height: WALL }).png().toBuffer();
const flipped = await sharp(band).flip().png().toBuffer();
const tiles = [];
for (let y = 0, i = 0; y < H; y += WALL, i += 1) tiles.push({ input: i % 2 ? flipped : band, left: 0, top: y });
// the desk: the shrunken scene's desk rows, its outermost columns stretched out to both edges
const deskH = Math.round((H - DESK) * scale);
const EDGE = 24;
const sceneImg = await sharp(input).resize(w, h).png().toBuffer();
const deskSide = (x, toW) =>
  sharp(sceneImg).extract({ left: x, top: h - deskH, width: EDGE, height: deskH }).resize(toW, deskH, { fit: "fill" }).png().toBuffer();
const deskL = await deskSide(0, left + EDGE);
const deskR = await deskSide(w - EDGE, W - left - w + EDGE);
// the scene with its left, right and top edges faded out
const scene = await sharp(sceneImg).raw().toBuffer();
const rgba = Buffer.alloc(w * h * 4);
for (let y = 0; y < h; y += 1) {
  for (let x = 0; x < w; x += 1) {
    const d = Math.min(x, w - 1 - x, y);
    // the desk rows stay whole: the stretched edge columns carry them on exactly
    const a = y >= h - deskH ? 1 : Math.min(1, d / FADE);
    const i = y * w + x;
    rgba[i * 4] = scene[i * 3]; rgba[i * 4 + 1] = scene[i * 3 + 1]; rgba[i * 4 + 2] = scene[i * 3 + 2];
    rgba[i * 4 + 3] = Math.round(255 * a * a * (3 - 2 * a));
  }
}
const faded = await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
const out = await sharp({ create: { width: W, height: H, channels: 3, background: "#000" } })
  .composite([...tiles, { input: deskL, left: 0, top: H - deskH }, { input: deskR, left: left + w - EDGE, top: H - deskH }, { input: faded, left, top }])
  .webp({ quality: 76 })
  .toBuffer();
await writeFile(path.join(DIR, `${dst}.webp`), out);
console.log(`${dst}: ${W}x${H}, scene at ${Math.round(scale * 100)}%, ${Math.round(out.length / 1024)} KB`);
