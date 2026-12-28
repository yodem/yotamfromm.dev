// Hebrew-aware text normalisation for the site search. Pure functions, no dependencies, safe in the browser.
//
// - niqqud, cantillation, meteg, shin/sin dots and presentation forms are removed (NFKD per character);
// - final letters fold to their medial form (ך→כ ם→מ ן→נ ף→פ ץ→צ), wherever they are typed;
// - geresh/gershayim and quote marks inside abbreviations are dropped (שד"ל = שד״ל = שדל);
// - maqaf, sof pasuq, paseq and all other punctuation break words;
// - attached prefixes (ו ה ב ל מ ש כ and combinations such as וה, של, מה, וכש) are handled by matching against
//   prefix-stripped VARIANTS, never by rewriting the word (so משה stays משה and still matches).
//
// Every normalised character keeps the offset of the original character it came from, so highlight ranges
// point into the original, pointed text.

const FINALS: Record<string, string> = { "ך": "כ", "ם": "מ", "ן": "נ", "ף": "פ", "ץ": "צ" };

/** Hebrew points and accents, U+0591-U+05C7, minus the punctuation signs handled as breaks. */
const isHebrewMark = (cp: number): boolean =>
  cp >= 0x0591 && cp <= 0x05c7 && cp !== 0x05be && cp !== 0x05c0 && cp !== 0x05c3 && cp !== 0x05c6;
/** Other combining marks (Latin accents after NFKD, zero-width joiners). */
const isOtherMark = (cp: number): boolean =>
  (cp >= 0x0300 && cp <= 0x036f) || cp === 0x200c || cp === 0x200d || cp === 0x200e || cp === 0x200f;
/** Dropped without breaking the word: geresh, gershayim, ASCII and typographic quotes and apostrophes. */
const isWordInternalQuote = (ch: string): boolean => /^['"׳״‘’‚‛“”„‟`´]$/.test(ch);
const isHebrewLetter = (ch: string): boolean => ch >= "א" && ch <= "ת";
const isWordChar = (ch: string): boolean => isHebrewLetter(ch) || /^[\p{L}\p{N}]$/u.test(ch);

export const foldFinals = (s: string): string => s.replace(/[ךםןףץ]/g, (c) => FINALS[c]);

export interface Normalized {
  /** Normalised text: word characters plus single spaces where the source had a break. */
  norm: string;
  /** map[i] is the offset in the source of norm[i]; map[norm.length] is the source length. */
  map: number[];
}

/** Normalise with an offset map back into the source. Breaks become one space; leading/trailing ones are kept. */
export function normalizeWithMap(src: string): Normalized {
  let norm = "";
  const map: number[] = [];
  let i = 0;
  for (const raw of src) {
    const at = i;
    i += raw.length;
    for (const ch of raw.normalize("NFKD")) {
      const cp = ch.codePointAt(0)!;
      if (isHebrewMark(cp) || isOtherMark(cp) || isWordInternalQuote(ch)) continue;
      const out = isWordChar(ch) ? foldFinals(ch.toLowerCase()) : " ";
      if (out === " " && norm.endsWith(" ")) continue;
      // One map entry per UTF-16 code unit of norm (an astral letter is two), so map stays aligned with norm.
      for (let k = 0; k < out.length; k++) {
        norm += out[k];
        map.push(at);
      }
    }
  }
  map.push(src.length);
  return { norm, map };
}

/** Marks removed, nothing else changed (for display and tests). */
export const stripMarks = (s: string): string =>
  Array.from(s)
    .map((raw) =>
      Array.from(raw.normalize("NFKD"))
        .filter((ch) => {
          const cp = ch.codePointAt(0)!;
          return !isHebrewMark(cp) && !isOtherMark(cp);
        })
        .join(""),
    )
    .join("");

/** The normalised words of a text, joined by single spaces. */
export const normalize = (s: string): string => normalizeWithMap(s).norm.trim();

export interface Token {
  norm: string;
  /** Offsets into the ORIGINAL text: src.slice(start, end) is the word as written, points included. */
  start: number;
  end: number;
}

export function tokenize(src: string): Token[] {
  const { norm, map } = normalizeWithMap(src);
  const out: Token[] = [];
  const re = /[^ ]+/g;
  for (let m = re.exec(norm); m; m = re.exec(norm)) {
    const a = m.index;
    const b = a + m[0].length;
    // end: the source offset of the next normalised char, pulled back over trailing marks and quotes.
    // Steps back by whole code points, so an astral character is never split between its surrogates.
    let end = map[b];
    while (end > map[b - 1] + 1) {
      const lowAt = end - 1;
      const pair = lowAt > 0 && /[\uDC00-\uDFFF]/.test(src[lowAt]) && /[\uD800-\uDBFF]/.test(src[lowAt - 1]);
      const start = pair ? lowAt - 1 : lowAt;
      const ch = src.slice(start, end);
      if (isWordChar(ch)) break;
      const cp = ch.codePointAt(0)!;
      if (isHebrewMark(cp) || isOtherMark(cp)) break;
      end = start;
    }
    out.push({ norm: m[0], start: map[a], end });
  }
  return out;
}

const PREFIX_LETTERS = new Set(["ו", "ה", "ב", "ל", "מ", "ש", "כ"]);
const MAX_PREFIX = 4;
const MIN_STEM = 2;

/** True if `p` can be a run of attached prefixes: ו only first, ה only last (the article). */
function isPrefixRun(p: string): boolean {
  for (let k = 0; k < p.length; k++) {
    const c = p[k];
    if (!PREFIX_LETTERS.has(c)) return false;
    if (c === "ו" && k !== 0) return false;
    if (c === "ה" && k !== p.length - 1) return false;
  }
  return true;
}

/** The token itself first, then each form with an attached-prefix run removed (stem of 2+ letters). */
export function prefixVariants(token: string): string[] {
  const out = [token];
  if (!isHebrewLetter(token[0] ?? "")) return out;
  for (let n = 1; n <= MAX_PREFIX && token.length - n >= MIN_STEM; n++) {
    if (isPrefixRun(token.slice(0, n))) out.push(token.slice(n));
    else break;
  }
  return out;
}

/** Match strength, both arguments already normalised words. 0 means no match. */
export const MATCH = { exact: 3, partial: 2, strippedExact: 1.5, bothStripped: 1.2, strippedPartial: 1 } as const;

export function matchToken(q: string, d: string): number {
  if (!q || !d) return 0;
  if (q === d) return MATCH.exact;
  if (q.length >= 2 && d.startsWith(q)) return MATCH.partial;
  const dv = prefixVariants(d).slice(1);
  if (dv.includes(q)) return MATCH.strippedExact;
  // Query-side stripping only for stems of 3+ letters, so בזה does not match מזה through the bare זה.
  const qv = prefixVariants(q).slice(1).filter((x) => x.length >= 3);
  if (qv.some((x) => x === d || dv.includes(x))) return MATCH.bothStripped;
  if (q.length >= 3 && dv.some((x) => x.startsWith(q))) return MATCH.strippedPartial;
  return 0;
}

/** Query words, normalised. */
export const queryTokens = (q: string): string[] => normalize(q).split(" ").filter(Boolean);
