// r4 H4-10: the site is rounded everywhere, the philosopher side included. One radius scale lives in DESIGN.md's
// token block (and tokens.css); no card, button or newsletter rule may resolve to a zero radius, and every button
// is the same pill.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const web = process.cwd();
const tokensCss = fs.readFileSync(path.join(web, "src", "styles", "tokens.css"), "utf8");

// Every definition of every custom property in tokens.css (scene rules redefine --radius, so keep them all).
const defs = new Map<string, string[]>();
for (const m of tokensCss.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
  defs.set(m[1], [...(defs.get(m[1]) ?? []), m[2].trim()]);
}

// Every value a CSS value can resolve to after substituting tokens (each definition of a token is one branch).
function resolve(value: string, seen: string[] = []): string[] {
  const m = value.match(/var\(\s*(--[\w-]+)\s*(?:,\s*([^)]*))?\)/);
  if (!m) return [value.trim()];
  const [whole, name, fallback] = m;
  if (seen.includes(name)) return [value];
  const options = defs.get(name) ?? (fallback !== undefined ? [fallback] : []);
  if (!options.length) throw new Error(`undefined token ${name}`);
  return options.flatMap((o) => resolve(value.replace(whole, o), [...seen, name]));
}
const px = (v: string) => {
  const m = v.trim().match(/^(-?[\d.]+)(px)?$/);
  return m ? Number(m[1]) : NaN;
};
const isZero = (v: string) => v.split(/[\s/]+/).filter(Boolean).some((part) => px(part) === 0);

function walk(dir: string): string[] {
  return fs.readdirSync(dir).flatMap((n) => {
    const f = path.join(dir, n);
    return fs.statSync(f).isDirectory() ? walk(f) : [f];
  });
}
type Rule = { file: string; selector: string; body: string };
const rules: Rule[] = walk(path.join(web, "src"))
  .filter((f) => f.endsWith(".css") && !f.endsWith(path.join("styles", "tokens.css")))
  .flatMap((file) => {
    const text = fs.readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    return [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
      file: path.relative(web, file),
      selector: m[1].trim().replace(/\s+/g, " "),
      body: m[2],
    }));
  });
const radiusDecls = (body: string) =>
  [...body.matchAll(/(border(?:-[\w-]+)?-radius)\s*:\s*([^;]+)/g)].map((m) => ({ prop: m[1], value: m[2].trim() }));

// The surfaces H4-10 names: cards, buttons (every .btn, every submit, every call to action) and the newsletter.
const GUARDED = /\.card\b|\.card-|\.btn\b|button|\[type="submit"\]|-cta\b|subscribe|newsletter/;

describe("radius scale (DESIGN.md tokens)", () => {
  const one = (name: string) => {
    const all = resolve(`var(${name})`);
    expect(new Set(all).size, `${name} has one value`).toBe(1);
    return px(all[0]);
  };
  it("cards 20-24px, large blocks 28-32px, images 16-20px", () => {
    expect(one("--r-card")).toBeGreaterThanOrEqual(20);
    expect(one("--r-card")).toBeLessThanOrEqual(24);
    expect(one("--r-block")).toBeGreaterThanOrEqual(28);
    expect(one("--r-block")).toBeLessThanOrEqual(32);
    expect(one("--r-image")).toBeGreaterThanOrEqual(16);
    expect(one("--r-image")).toBeLessThanOrEqual(20);
  });
  it("buttons are pills", () => {
    expect(one("--r-button")).toBeGreaterThanOrEqual(999);
  });
  it("no scene radius is square, the philosopher's included", () => {
    for (const name of ["--radius", "--r-phil", "--r-dev", "--r-admin", "--r-term"]) {
      for (const v of resolve(`var(${name})`)) expect(px(v), `${name} -> ${v}`).toBeGreaterThanOrEqual(8);
    }
  });
  it("tokens.css and web/DESIGN.md carry the same radius block", () => {
    const design = fs.readFileSync(path.join(web, "DESIGN.md"), "utf8");
    const block = design.match(/```css\n([\s\S]*?)```/)![1];
    expect(tokensCss.startsWith(block.trimEnd())).toBe(true);
  });
});

describe("no card, button or newsletter rule uses radius 0", () => {
  it("finds the guarded rules", () => {
    const guarded = rules.filter((r) => GUARDED.test(r.selector) && radiusDecls(r.body).length);
    expect(guarded.length).toBeGreaterThan(5);
  });
  // 2026-12-23: a card's cover is flush with the card's edges, so it has no corners of its own (--r-0 is the inner edge of a
  // rounded parent that clips it). That holds only while the card itself is rounded and clips.
  const FLUSH_COVER = ".card-cover .image-slot";
  it("the flush cover sits in a card that is rounded and clips it", () => {
    const card = rules.find((r) => r.selector === ".card" && /border-radius/.test(r.body))!;
    expect(card.body).toMatch(/border-radius:\s*var\(--r-card\)/);
    expect(card.body).toMatch(/overflow:\s*hidden/);
  });
  it("every guarded border-radius resolves to a non-zero value", () => {
    const bad = rules
      .filter((r) => GUARDED.test(r.selector) && r.selector !== FLUSH_COVER)
      .flatMap((r) =>
        radiusDecls(r.body)
          .filter((d) => resolve(d.value).some(isZero))
          .map((d) => `${r.file}: ${r.selector} { ${d.prop}: ${d.value} }`),
      );
    expect(bad).toEqual([]);
  });
  it("the .btn base rule is the one pill shape", () => {
    const btn = rules.find((r) => r.file.endsWith(path.join("styles", "base.css")) && r.selector === ".btn");
    expect(btn).toBeDefined();
    expect(radiusDecls(btn!.body).map((d) => d.value)).toEqual(["var(--r-button)"]);
  });
  it("no rule squares a whole subtree (the retired r2 P1 override)", () => {
    const blanket = rules.filter(
      (r) => /\*/.test(r.selector) && radiusDecls(r.body).some((d) => resolve(d.value).some(isZero)),
    );
    expect(blanket.map((r) => `${r.file}: ${r.selector}`)).toEqual([]);
    const squared = rules.filter((r) => /--radius\s*:\s*var\(--r-0\)|--radius\s*:\s*0\b/.test(r.body));
    expect(squared.map((r) => `${r.file}: ${r.selector}`)).toEqual([]);
  });
});

// r4 review P1: the developer hero, project entries and how-I-work tools, the file tab and body of the developer and together cards, and the
// article's meta line, comments and next-to-read were square (computed 0). Each must carry a non-zero radius of its
// own, in every mode's stylesheet that draws it (the e2e radius spec checks the computed value in the browser).
describe("the developer hero, project list, card tabs and article end pieces are rounded", () => {
  const ROUNDED = [
    ".dev-hero",
    ".proj-item",
    ".proj-badge",
    ".how-tool",
    ".card-tab",
    ".card-body",
    ".read-meta",
    ".slot-comments",
    ".read-next",
  ];
  it.each(ROUNDED)("%s sets a non-zero border-radius", (sel) => {
    const own = rules.filter((r) => r.selector.split(",").map((s) => s.trim()).includes(sel));
    const decls = own.flatMap((r) => radiusDecls(r.body));
    expect(decls.length, `${sel} has a border-radius`).toBeGreaterThan(0);
    for (const d of decls) expect(resolve(d.value).some(isZero), `${sel} { ${d.prop}: ${d.value} }`).toBe(false);
  });
});
