#!/usr/bin/env node
// Number trace for a rewritten item: every number in the new body (outside fenced code) must appear in one of the
// reference files (the item's previous version, the research notes). A rewrite may drop a number, never invent one.
//   node web/scripts/content/numbers-trace.mjs <new.md> <reference>...
// exit 0: every number traced   exit 1: untraced numbers (printed)   exit 2: usage or input error
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const stripFront = (md) => md.replace(/^---\n[\s\S]*?\n---\n/, "");
// fenced code is exempt (real commands and output); inline code is not, so a number cannot hide in backticks
const stripCode = (s) => s.replace(/```[\s\S]*?```/g, "");
// 1,090 and 1090 are the same number; a trailing full stop is punctuation
const norm = (n) => n.replace(/[,‏]/g, "").replace(/\.$/, "");

export function numbersOf(text) {
  return [...new Set((text.match(/\d[\d,.]*/g) ?? []).map(norm).filter(Boolean))];
}

// a reference may write 700k, 1.2M or a range 103-113k: each also counts as the full number (the suffix applies to both
// ends of a range); a page that writes 700,000 is then traced
const SCALE = { k: 1e3, m: 1e6 };
export function scaledOf(text) {
  const out = [];
  for (const m of text.matchAll(/(\d[\d,.]*)(?:\s*[-–]\s*(\d[\d,.]*))?\s*([kKmM])\b/g)) {
    for (const n of [m[1], m[2]].filter(Boolean)) {
      const v = Number(norm(n)) * SCALE[m[3].toLowerCase()];
      if (Number.isFinite(v)) out.push(String(Math.round(v)));
    }
  }
  return out;
}

export function untraced(newMd, refs) {
  const known = new Set(refs.flatMap((r) => [...numbersOf(r), ...scaledOf(r)]));
  return numbersOf(stripCode(stripFront(newMd))).filter((n) => !known.has(n));
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const [file, ...refFiles] = process.argv.slice(2);
  if (!file || !refFiles.length) { console.error("usage: numbers-trace.mjs <new.md> <reference>..."); process.exit(2); }
  let md, refs;
  try {
    md = await readFile(file, "utf8");
    refs = await Promise.all(refFiles.map((f) => readFile(f, "utf8")));
  } catch (e) { console.error(String(e)); process.exit(2); }
  const bad = untraced(md, refs);
  console.log(JSON.stringify({ file, untraced: bad, pass: bad.length === 0 }));
  process.exit(bad.length ? 1 : 0);
}
