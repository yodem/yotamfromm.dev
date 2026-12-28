// Fails (exit 1, with file:line) when app CSS or TSX uses a design value that is not a DESIGN.md token.
//   node scripts/check-tokens.mjs [root]      root = the web/ folder (default: this script's parent)
// Rules, ported from the design run's tools/check-tokens.mjs:
//   - tokens.css opens with DESIGN.md's css block, byte for byte; every colour in the app wiring after it
//     is a colour DESIGN.md defines.
//   - every other *.css under src/: only var(--token) with a defined token, no colour literals, no length or
//     duration literals (px rem em ms s vw vh ...), only documented min-width breakpoints. Allowed bare values:
//     0, unitless numbers (stroke widths, z-index, counts), %, fr.
//   - *.tsx / *.ts under src/: no colour literals; inline style={{...}} values must be var(--token).
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), ".."));
const designPath = [join(ROOT, "DESIGN.md"), join(ROOT, "..", "DESIGN.md")].find(existsSync);
if (!designPath) {
  // A deploy that uses web/ alone as its root has no DESIGN.md above it; the check already ran in the repo.
  if (process.env.VERCEL) { console.log("tokens: DESIGN.md not in the deploy root, skipped (VERCEL)"); process.exit(0); }
  console.error("DESIGN.md not found next to or above the web folder");
  process.exit(2);
}
const design = readFileSync(designPath, "utf8");
const tokenBlock = design.match(/```css\n([\s\S]*?)```/)[1];
const defined = new Set([...tokenBlock.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
// Variables that are wiring, not design: next/font's per-subset font variables (src/fonts/index.ts).
for (const v of ["rubik", "frank"]) for (const s of ["latin", "hebrew", "latin-ext"]) defined.add(`--font-${v}-${s}`);
defined.add("--header-h"); // the header row height, set on :root in shell.css and read by the home hero
defined.add("--i"); // per-step index the flow diagram sets inline (an integer, not a design value)
for (const pose of ["hero-tall", "hero-sm", "hero-md", "hero-lg", "hero-xl", "hero-pano", "hero-pano-short"]) defined.add(`--hero-pic-${pose}`); // the hero pictures, set inline by HomeHero from the manifest
defined.add("--fan"); // home story fan: 0 closed to 1 open, a registered number driven by a scroll-driven animation (home.css)
defined.add("--cv-spine"); defined.add("--cv-progress"); // CV timeline wiring: a spine offset built from tokens, a 0-1 scroll progress
const breakpoints = new Set([...tokenBlock.matchAll(/@media \(min-width: ([\d.]+rem)\)/g)].map((m) => m[1]));
const designColours = new Set([...tokenBlock.matchAll(/#[0-9a-fA-F]{6}\b/g)].map((m) => m[0].toUpperCase()));

let errors = 0;
const fail = (file, line, msg) => { errors += 1; console.error(`${relative(ROOT, file)}:${line}: ${msg}`); };
const lineOf = (text, index) => text.slice(0, index).split("\n").length;

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((n) => {
    const f = join(dir, n);
    return statSync(f).isDirectory() ? walk(f) : [f];
  });
}
// Blank out comments but keep newlines, so line numbers stay right.
const blank = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));

const UNITS = "px|rem|em|ms|s|vw|vh|svh|svw|dvh|dvw|lvh|lvw|vmin|vmax|ch|ex|pt|pc|cm|mm|in|q";
const LENGTH = new RegExp(`(?<![\\w-])(-?\\d*\\.?\\d+)(${UNITS})\\b`, "gi");
const COLOUR = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|\boklch\(|\boklab\(|\bcolor-mix\(/g;

const src = join(ROOT, "src");
const files = walk(src);

// tokens.css
const tokensFile = files.find((f) => f.endsWith(join("styles", "tokens.css")));
if (!tokensFile) fail(join(src, "styles", "tokens.css"), 1, "tokens.css is missing");
else {
  const t = readFileSync(tokensFile, "utf8");
  if (!t.includes(tokenBlock.trimEnd())) fail(tokensFile, 1, "does not contain DESIGN.md's css block verbatim");
  const after = t.slice(t.indexOf(tokenBlock.trimEnd()) + tokenBlock.trimEnd().length);
  for (const m of after.matchAll(/#[0-9a-fA-F]{6}\b/g)) {
    if (!designColours.has(m[0].toUpperCase())) fail(tokensFile, lineOf(t, t.length - after.length + m.index), `colour ${m[0]} is not in DESIGN.md`);
  }
}

// other CSS
for (const f of files.filter((x) => x.endsWith(".css") && x !== tokensFile)) {
  const raw = readFileSync(f, "utf8");
  const css = blank(raw).replace(/@font-face\s*{[^}]*}/g, (m) => m.replace(/[^\n]/g, " "));
  for (const m of css.matchAll(/var\((--[\w-]+)/g)) if (!defined.has(m[1])) fail(f, lineOf(css, m.index), `unknown token ${m[1]}`);
  for (const m of css.matchAll(/@media[^{]*min-width:\s*([\d.]+\w+)/g)) {
    if (!breakpoints.has(m[1])) fail(f, lineOf(css, m.index), `undocumented breakpoint ${m[1]}`);
  }
  // Media- and container-query conditions are not design values; drop them before the literal scan.
  const body = css.replace(/@(media|container)[^{]*{/g, (m) => m.replace(/[^\n]/g, " ").replace(/ $/, "{"));
  for (const m of body.matchAll(COLOUR)) fail(f, lineOf(body, m.index), `literal colour ${m[0]}`);
  // r8 H1: the hero is one viewport less the header row: the one allowed viewport-unit expression.
  const bodyLit = body.replace(/calc\(100svh - var\(--header-h[^)]*\)\)/g, (m) => m.replace(/[^\n]/g, " "));
  for (const m of bodyLit.matchAll(LENGTH)) fail(f, lineOf(bodyLit, m.index), `literal length/duration ${m[0]}`);
}

// TSX / TS
for (const f of files.filter((x) => /\.(tsx|ts)$/.test(x))) {
  const text = readFileSync(f, "utf8");
  const code = blank(text.replace(/^\s*\/\/.*$/gm, (m) => m.replace(/[^\n]/g, " ")));
  for (const m of code.matchAll(/#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|\brgba?\(|\bhsla?\(|\boklch\(/g)) fail(f, lineOf(code, m.index), `literal colour ${m[0]}`);
  for (const m of code.matchAll(/style=\{\{([\s\S]*?)\}\}/g)) {
    m[1] = m[1].replace(/["']?--i["']?\s*:\s*[^,}]+/g, ""); // the flow diagram's step index
    for (const v of m[1].matchAll(/:\s*(["'`])(.*?)\1/g)) {
      if (!/^var\(--[\w-]+\)$/.test(v[2])) fail(f, lineOf(code, m.index), `inline style literal "${v[2]}"`);
    }
    for (const v of m[1].matchAll(/:\s*(-?\d+(?:\.\d+)?)\b/g)) fail(f, lineOf(code, m.index), `inline style number ${v[1]}`);
  }
}

if (errors) { console.error(`\n${errors} token violation(s)`); process.exit(1); }
console.log(`tokens ok: ${defined.size} tokens, tokens.css matches DESIGN.md, app CSS and TSX use only those`);
