#!/usr/bin/env node
// The site icon (r8 G2, R-VI-17): ONE source, public/icon.svg (the guide character's visor with two teal eyes and the
// quill-nib antenna with its amber tip, on a cream rounded square; readable at 16 px in light and dark tabs). This script
// renders every other size from it, so nothing is drawn twice:
//   public/icon-32.png (favicon), public/apple-touch-icon.png (180), public/icons/icon-192.png, public/icons/icon-512.png.
// The header logo (src/components/SiteMark.tsx) draws the same SVG markup, read from the same file at build time.
//   node web/scripts/images/icon.mjs
import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const ICON_SOURCE = "public/icon.svg";
export const ICON_OUTPUTS = [
  { file: "public/icon-32.png", size: 32 },
  { file: "public/apple-touch-icon.png", size: 180 },
  { file: "public/icons/icon-192.png", size: 192 },
  { file: "public/icons/icon-512.png", size: 512 },
];

export async function main() {
  const { default: sharp } = await import("sharp");
  const svg = await readFile(path.join(WEB, ICON_SOURCE));
  for (const { file, size } of ICON_OUTPUTS) {
    const out = path.join(WEB, file);
    await mkdir(path.dirname(out), { recursive: true });
    await writeFile(out, await sharp(svg, { density: Math.ceil((72 * size) / 32) * 2 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer());
    console.log(`${file} ${size}x${size}`);
  }
}

if (process.argv[1] && import.meta.url === new URL(`file://${path.resolve(process.argv[1])}`).href) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
