#!/usr/bin/env node
// Where the characters' antenna tips are in each hero picture (r11): the first row from the top with amber pixels (the round
// light on each quill-nib antenna, #F0B45A), as a share of the picture's height. tests/e2e/home-hero.spec.ts keeps these
// numbers (TIPS) to check that the headline ends above the antennae at every screen size; re-run after making a picture.
//
//   node web/scripts/images/hero-tips.mjs [pose ...]     (default: every hero-* picture but hero-wide)
//
// exit 0: printed   exit 2: a picture is missing
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../public/media/character");
const POSES = ["hero-tall", "hero-sm", "hero-md", "hero-lg", "hero-xl", "hero-pano", "hero-pano-short"];

/** @param {Buffer} data @param {{width: number, height: number, channels: number}} info */
export function firstAmberRow(data, { width, height, channels }) {
  for (let y = 0; y < height; y += 1) {
    let n = 0;
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * channels;
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      if (r > 200 && g > 130 && g < 200 && b < 110 && r - b > 120) n += 1;
    }
    if (n >= 4) return y;
  }
  return -1;
}

async function main() {
  const poses = process.argv.slice(2).length ? process.argv.slice(2) : POSES;
  for (const pose of poses) {
    try {
      const { data, info } = await sharp(path.join(DIR, `${pose}.webp`)).raw().toBuffer({ resolveWithObject: true });
      const y = firstAmberRow(data, info);
      console.log(`${pose}\t${info.width}x${info.height}\t${y < 0 ? "no tips found" : (y / info.height).toFixed(3)}`);
    } catch (e) {
      console.error(`${pose}: ${e instanceof Error ? e.message : e}`);
      process.exit(2);
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
