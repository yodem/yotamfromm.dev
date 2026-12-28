// A small bidi resolver for the exports (r6 G27): enough of the Unicode bidi algorithm for Hebrew prose with Latin
// words, numbers and URLs inside it. Not a full UBA (no explicit embeddings, no number-separator subtleties), which
// the site's text never needs. Used by the PDF (visual reordering per line) and the Word export (run direction).

export type Dir = "rtl" | "ltr";

const HEBREW = /[֐-׿יִ-ﭏ]/;
const ARABIC = /[؀-ۿݐ-ݿ]/;
const MARK = /\p{M}/u;
const LETTER = /\p{L}/u;
const DIGIT = /\p{Nd}/u;

type Cls = "R" | "L" | "N" | "M";

function cls(ch: string): Cls {
  if (HEBREW.test(ch) && !MARK.test(ch)) return LETTER.test(ch) || /[־׀׃׆׳״]/.test(ch) ? "R" : "N";
  if (MARK.test(ch)) return "M";
  if (ARABIC.test(ch)) return "R";
  if (LETTER.test(ch) || DIGIT.test(ch)) return "L";
  return "N";
}

/** True when the text holds any right-to-left letter. */
export const hasRtl = (s: string): boolean => [...s].some((c) => cls(c) === "R");

export interface DirRun {
  text: string;
  dir: Dir;
}

/**
 * Splits a paragraph (in logical order) into runs of one resolved direction. Neutrals between two LTR characters
 * are LTR; every other neutral takes the base direction; a combining mark takes its base character's direction.
 */
export function dirRuns(text: string, base: Dir = hasRtl(text) ? "rtl" : "ltr"): DirRun[] {
  const chars = [...text];
  const c = chars.map(cls);
  // marks follow their base
  for (let i = 0; i < c.length; i++) if (c[i] === "M") c[i] = i > 0 ? c[i - 1] : "N";
  const strongAt = (i: number, step: 1 | -1): Cls | null => {
    for (let j = i; j >= 0 && j < c.length; j += step) if (c[j] === "R" || c[j] === "L") return c[j];
    return null;
  };
  const resolved: Dir[] = c.map((k, i) => {
    if (k === "R") return "rtl";
    if (k === "L") return "ltr";
    const before = strongAt(i, -1) ?? (base === "rtl" ? "R" : "L");
    const after = strongAt(i, 1) ?? (base === "rtl" ? "R" : "L");
    if (before === after) return before === "R" ? "rtl" : "ltr";
    return base;
  });
  const out: DirRun[] = [];
  chars.forEach((ch, i) => {
    const last = out[out.length - 1];
    if (last && last.dir === resolved[i]) last.text += ch;
    else out.push({ text: ch, dir: resolved[i] });
  });
  return out;
}

const MIRROR: Record<string, string> = { "(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{", "<": ">", ">": "<", "«": "»", "»": "«" };

/** Grapheme-ish clusters: a base character plus the combining marks after it. */
function clusters(s: string): string[] {
  const out: string[] = [];
  for (const ch of s) {
    if (MARK.test(ch) && out.length) out[out.length - 1] += ch;
    else out.push(ch);
  }
  return out;
}

/**
 * One line in visual order (left to right), for drawing. In an RTL line the runs are reversed and each RTL run is
 * reversed cluster by cluster (marks stay after their base) with its brackets mirrored; LTR runs keep their order.
 */
export function visualLine(text: string, base: Dir = hasRtl(text) ? "rtl" : "ltr"): string {
  const runs = dirRuns(text, base);
  const ordered = base === "rtl" ? [...runs].reverse() : runs;
  return ordered
    .map((r) =>
      r.dir === "rtl"
        ? clusters(r.text)
            .reverse()
            .map((cl) => (MIRROR[cl] ?? cl))
            .join("")
        : r.text,
    )
    .join("");
}
