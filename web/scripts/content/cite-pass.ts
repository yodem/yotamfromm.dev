// Citation pass of the /content pipeline: which checks a mode gets, and the rewrite-once rule.
// A paragraph whose quotes do not all verify is rewritten once; if it still fails, it is marked [NEEDS REVIEW]
// and left for Yotam. The rule is code, not command prose, so a model cannot talk itself past it.
// Runtime imports of sibling files are avoided (Node type stripping cannot resolve extension-less imports), so
// the quote extractor and normaliser from quote-check.ts are passed in by the caller.
import type { Mode } from "../../src/lib/schema";

export const NEEDS_REVIEW = "[NEEDS REVIEW]";

export interface Checks {
  /** Verbatim quotes checked against their sources (Sefaria for Jewish texts). */
  citations: boolean;
  /** Numbers and claims checked against his repos and approved CV facts. */
  facts: boolean;
}

/** Philosopher: citations. Developer: facts instead of citations. Together: both. */
export function checksFor(mode: Mode): Checks {
  if (mode === "developer") return { citations: false, facts: true };
  if (mode === "together") return { citations: true, facts: true };
  return { citations: true, facts: false };
}

export type ParagraphDecision = "ok" | "rewrite" | "needs-review";

/** attempt 0 is the first draft; attempt 1 is the single rewrite. */
export function decideParagraph(v: { failing: number }, attempt: number): ParagraphDecision {
  if (v.failing === 0) return "ok";
  return attempt === 0 ? "rewrite" : "needs-review";
}

export interface QuoteVerdict {
  quote: string;
  verified: boolean;
  /** The citation the evidence entry vouches for (EvidenceEntry.citation), e.g. "פרקי אבות, ה, יט". */
  citation?: string;
}

export interface ParagraphVerdict {
  paragraph: number;
  failing: number;
  failingQuotes: string[];
}

/** The quote extractor and normaliser from quote-check.ts, injected (see the header). */
export interface CiteDeps {
  extract: (markdown: string) => Array<{ paragraph: number; text: string; citation?: string }>;
  normalize: (s: string) => string;
}

const paragraphs = (md: string): string[] =>
  md
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

const ELISION = /\[\s*(?:\.\.\.|…)\s*\]|\.\.\.|…/;

/** A verified evidence quote as its elision-separated segments, each normalised. Never joined across an elision. */
const segmentsOf = (quote: string, norm: (s: string) => string): string[] =>
  quote.split(ELISION).map(norm).filter(Boolean);

/**
 * True when every elision-separated segment of the draft quote lies, as whole words, inside a single segment of
 * the verified evidence, in order. A draft segment may not span an elision of the evidence: the words the
 * evidence left out were never checked, so joining across them would invent a contiguous quotation.
 */
function coveredBy(quote: string, evidence: string[], norm: (s: string) => string): boolean {
  let seg = 0;
  let pos = 0;
  let any = false;
  for (const raw of quote.split(ELISION)) {
    const want = norm(raw);
    if (!want) continue;
    let found = false;
    while (seg < evidence.length) {
      const i = ` ${evidence[seg]} `.indexOf(` ${want} `, pos);
      if (i !== -1) {
        pos = i + want.length + 1;
        found = true;
        break;
      }
      seg++;
      pos = 0;
    }
    if (!found) return false;
    any = true;
  }
  return any;
}

/** Citations compare on letters and digits only, so "פרקי אבות, ה, יט" equals "פרקי אבות ה יט". */
const citationKey = (c: string | undefined, norm: (s: string) => string): string | undefined => {
  const k = c === undefined ? "" : norm(c);
  return k || undefined;
};

/**
 * One verdict per paragraph. A quote in the draft passes only when a verified evidence quote covers it: the
 * same words, or a shorter whole-word excerpt of them (an excerpt of a verbatim quote is verbatim), never
 * joined across an elision of the evidence. A quote that carries a citation in the draft passes only on
 * evidence whose citation is the same (evidence with no citation cannot vouch for it); a bare "(שם)" takes the
 * previous quote's citation, and fails when there is none. A quote with no citation passes on wording alone.
 * A quote with no verified evidence entry fails.
 */
export function paragraphVerdicts(
  markdown: string,
  results: QuoteVerdict[],
  deps: CiteDeps,
): ParagraphVerdict[] {
  const norm = deps.normalize;
  const verified = results
    .filter((r) => r.verified)
    .map((r) => ({ segments: segmentsOf(r.quote, norm), citation: citationKey(r.citation, norm) }));
  const IBID = norm("שם");
  const verdicts = paragraphs(markdown).map((_, paragraph) => ({ paragraph, failing: 0, failingQuotes: [] as string[] }));
  let previous: string | undefined;
  for (const q of deps.extract(markdown)) {
    let cite = citationKey(q.citation, norm);
    const ibid = cite === IBID;
    if (ibid) cite = previous;
    const ok =
      !(ibid && cite === undefined) &&
      verified.some((v) => (cite === undefined || v.citation === cite) && coveredBy(q.text, v.segments, norm));
    if (cite !== undefined) previous = cite;
    if (ok) continue;
    const v = verdicts[q.paragraph];
    if (!v) continue;
    v.failing++;
    v.failingQuotes.push(q.text);
  }
  return verdicts;
}

/**
 * Apply the rule to a whole draft. Returns the paragraphs to rewrite (attempt 0) or the draft with failing
 * paragraphs marked (attempt >= 1). A paragraph already marked is not marked again.
 */
export function applyCiteDecisions(
  markdown: string,
  results: QuoteVerdict[],
  attempt: number,
  deps: CiteDeps,
): { markdown: string; rewrite: number[]; needsReview: number[]; verdicts: ParagraphVerdict[] } {
  const verdicts = paragraphVerdicts(markdown, results, deps);
  const rewrite: number[] = [];
  const needsReview: number[] = [];
  const paras = paragraphs(markdown);
  verdicts.forEach((v) => {
    const d = decideParagraph(v, attempt);
    if (d === "rewrite") rewrite.push(v.paragraph);
    if (d === "needs-review") {
      needsReview.push(v.paragraph);
      if (!paras[v.paragraph].includes(NEEDS_REVIEW)) paras[v.paragraph] = `${paras[v.paragraph]} ${NEEDS_REVIEW}`;
    }
  });
  return { markdown: paras.join("\n\n"), rewrite, needsReview, verdicts };
}
