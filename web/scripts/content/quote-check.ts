// Verbatim-quote checker for the /content pipeline (Phase 4). A quote must match its source word for word.
// Pure functions plus one injectable fetch, so tests run with no network. Self-contained on purpose: the CLI
// (pipeline.mjs) loads this file through Node's type stripping, which cannot resolve extension-less imports.
//
// What "word for word" means here, decided 2026-10-22 (Yotam asleep; recorded in the Phase 4 report):
// - Compared: the letters and the niqqud of every word, in order, as whole words.
// - Ignored: cantillation (te'amim), meteg, paseq/sof pasuq, punctuation, quote marks, HTML and Sefaria
//   footnotes, maqaf (read as a space) and whitespace. Yotam quotes without te'amim and with his own commas.
// - Niqqud-only differences get their own status, "niqqud-differs", which is NOT verified unless the
//   evidence entry says allowNiqqudDifference (for an unpointed quote of a pointed edition).
// - The Tetragrammaton (יְהֹוָה) equals ה׳ / ה', the way Yotam writes it; Sefaria's {ס}/{פ} markers are dropped.
// - "[...]", "[…]" and "..." mark an elision: each segment must appear in the source, in order.
// - A source the checker cannot read is "source-unavailable": never a pass, always Yotam's call.

export type QuoteStatus = "match" | "niqqud-differs" | "mismatch" | "source-unavailable";

export interface QuoteResult {
  status: QuoteStatus;
  /** The first segment that failed, normalised, for the report. */
  failedSegment?: string;
}

export interface EvidenceSource {
  /** sefaria: fetched by ref from the Sefaria API. trove / web / print: checked against `text`. */
  kind: "sefaria" | "trove" | "web" | "print";
  /** Sefaria ref ("Pirkei Avot 5:19"), Trove "<bookId>:p<page>", a URL, or a printed citation. */
  ref: string;
  /** The source passage as captured (required for anything but sefaria). */
  text?: string;
}

export interface EvidenceEntry {
  id: string;
  quote: string;
  source: EvidenceSource;
  /** The citation as it will appear in the draft, e.g. "פרקי אבות, ה, יט". */
  citation?: string;
  allowNiqqudDifference?: boolean;
}

export interface EvidenceResult {
  id: string;
  quote: string;
  ref: string;
  status: QuoteStatus;
  verified: boolean;
  failedSegment?: string;
  /** Carried from the entry so the cite pass can match a draft quote's citation to its source. */
  citation?: string;
}

export interface FetchLike {
  (url: string): Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;
}

const CANTILLATION = /[֑-ֽ֯׀׃׆]/g; // te'amim, meteg, paseq, sof pasuq, nun hafukha
const NIQQUD = /[ְ-ׇּֿׁׂׅׄ]/g;
const MAQAF = /־/g;
const TAGS_WITH_BODY = /<(sup|i)\b[^>]*class="[^"]*footnote[^"]*"[^>]*>[\s\S]*?<\/\1>/gi;
// Sefaria marks ketiv/qere as <span class="mam-kq-k">(ketiv)</span> <span class="mam-kq-q">[qere]</span>: quotes follow
// the qere (how the verse is read), so the ketiv is dropped and the qere's brackets become gaps.
const KETIV = /<span\b[^>]*class="[^"]*mam-kq-k[^"]*"[^>]*>[\s\S]*?<\/span>/gi;
const TAGS = /<[^>]+>/g;
const PARASHA = /\{[\u05E1\u05E4]\}/g; // {ס} {פ} open/closed section markers in Sefaria's Masoretic text
// The Tetragrammaton in any pointing (יְהֹוָה, יֱהֹוִה), with up to two prefix letters, reads as ה: Yotam writes
// ה׳ / ה' for it, which normalises to ה. A writing convention, not a change of words.
const TETRAGRAMMATON = /(?<![\p{L}\p{M}])((?:[\u05D5\u05D1\u05DC\u05DE\u05E9\u05D4\u05DB]\p{M}*){0,2})\u05D9\p{M}*\u05D4\p{M}*\u05D5\p{M}*\u05D4\p{M}*(?![\p{L}\p{M}])/gu;
const ELISION = /\[\s*(?:\.\.\.|…)\s*\]|\.\.\.|…/g;

/** Canonical form for comparison: letters (and niqqud unless niqqud:false), single spaces, nothing else. */
export function normalizeHebrew(s: string, opts: { niqqud?: boolean } = {}): string {
  let t = s.normalize("NFC");
  t = t.replace(TAGS_WITH_BODY, " ").replace(KETIV, " ").replace(TAGS, " ").replace(/&nbsp;|&thinsp;/g, " ");
  t = t.replace(PARASHA, " ").replace(CANTILLATION, "").replace(MAQAF, " ");
  t = t.replace(TETRAGRAMMATON, (_m, prefix: string) => `${prefix}\u05D4`);
  if (opts.niqqud === false) t = t.replace(NIQQUD, "");
  // Keep letters (any script), digits and Hebrew marks; everything else (punctuation, quotes, dashes) is a gap.
  t = t.replace(/[^\p{L}\p{N}ְ-ׇ]+/gu, " ");
  // NFC reorders combining marks canonically, so the same pointed word always compares equal.
  return t.normalize("NFC").trim().replace(/\s+/g, " ");
}

const wordsIn = (haystack: string, needle: string, from: number): number => {
  // Whole-word search on normalised strings (single spaces): returns the index after the match, or -1.
  const h = ` ${haystack} `;
  const i = h.indexOf(` ${needle} `, from);
  return i === -1 ? -1 : i + needle.length + 1;
};

function segmentsMatch(quote: string, source: string, niqqud: boolean): string | undefined {
  const src = normalizeHebrew(source, { niqqud });
  let pos = 0;
  for (const raw of quote.split(ELISION)) {
    const seg = normalizeHebrew(raw, { niqqud });
    if (!seg) continue;
    const next = wordsIn(src, seg, pos);
    if (next === -1) return seg;
    pos = next;
  }
  return undefined;
}

/** Check one quote against the full source text. */
export function checkQuote(quote: string, sourceText: string): QuoteResult {
  if (!normalizeHebrew(sourceText, { niqqud: false })) return { status: "source-unavailable" };
  if (!normalizeHebrew(quote.replace(ELISION, " "), { niqqud: false })) return { status: "mismatch", failedSegment: "" };
  const strict = segmentsMatch(quote, sourceText, true);
  if (strict === undefined) return { status: "match" };
  const loose = segmentsMatch(quote, sourceText, false);
  if (loose === undefined) return { status: "niqqud-differs", failedSegment: strict };
  return { status: "mismatch", failedSegment: loose };
}

/** The Hebrew text of a Sefaria v3 /api/v3/texts response, flattened to one string. */
export function sefariaTextFromResponse(body: unknown): string {
  const versions = (body as { versions?: Array<{ language?: string; text?: unknown }> } | null)?.versions;
  if (!Array.isArray(versions)) return "";
  const he = versions.find((v) => v.language === "he") ?? versions[0];
  const flat = (x: unknown): string[] => (Array.isArray(x) ? x.flatMap(flat) : typeof x === "string" ? [x] : []);
  return he ? flat(he.text).join(" ").trim() : "";
}

export const sefariaUrl = (ref: string): string =>
  `https://www.sefaria.org/api/v3/texts/${encodeURIComponent(ref)}?version=hebrew`;

/** Retry policy for Sefaria reads: a pure read, so retrying is safe. Only throttling (429) and server errors (5xx)
 *  or a network error are retried; a 404 or another 4xx is final. Four attempts, backoff from 2s doubling with jitter
 *  (Sefaria's throttle window outlasted a 1-3s backoff on 2026-11-20), and this is the
 *  only layer that retries (verifyEvidence calls it once per ref). */
export interface RetryOptions {
  attempts?: number;
  baseMs?: number;
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
}
const retryable = (status: number): boolean => status === 429 || status >= 500;
const realSleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/** Fetch a ref's Hebrew text from Sefaria; "" when it cannot be read (then the quote is source-unavailable). */
export async function fetchSefariaText(ref: string, fetchImpl: FetchLike, retry: RetryOptions = {}): Promise<string> {
  const attempts = Math.min(6, Math.max(1, Math.floor(Number.isFinite(retry.attempts) ? retry.attempts! : 4)));
  const base = Number.isFinite(retry.baseMs) && retry.baseMs! >= 0 ? retry.baseMs! : 2000;
  const sleep = retry.sleep ?? realSleep;
  const random = retry.random ?? Math.random;
  for (let i = 0; i < attempts; i++) {
    if (i > 0) await sleep(Math.round(base * 2 ** (i - 1) * (1 + random())));
    let res: Awaited<ReturnType<FetchLike>>;
    try {
      res = await fetchImpl(sefariaUrl(ref));
    } catch {
      continue; // network error: retry
    }
    if (res.ok) {
      let body: unknown;
      try {
        body = await res.json();
      } catch (e) {
        if (e instanceof SyntaxError) return ""; // malformed JSON is permanent
        continue; // the body read failed in transit: retry
      }
      try {
        return sefariaTextFromResponse(body);
      } catch {
        return ""; // an unexpected shape is permanent: source-unavailable, no retry
      }
    }
    if (!retryable(res.status)) return "";
  }
  return "";
}

/** Verify every evidence entry. Sefaria entries are fetched (one request per distinct ref). */
export async function verifyEvidence(
  entries: EvidenceEntry[],
  deps: { fetch: FetchLike; retry?: RetryOptions },
): Promise<EvidenceResult[]> {
  const cache = new Map<string, Promise<string>>();
  const textFor = (s: EvidenceSource): Promise<string> => {
    if (s.kind !== "sefaria") return Promise.resolve(s.text ?? "");
    if (!cache.has(s.ref)) cache.set(s.ref, fetchSefariaText(s.ref, deps.fetch, deps.retry));
    return cache.get(s.ref)!;
  };
  const out: EvidenceResult[] = [];
  for (const e of entries) {
    const r = checkQuote(e.quote, await textFor(e.source));
    const verified = r.status === "match" || (r.status === "niqqud-differs" && e.allowNiqqudDifference === true);
    out.push({
      id: e.id,
      quote: e.quote,
      ref: e.source.ref,
      status: r.status,
      verified,
      failedSegment: r.failedSegment,
      ...(e.citation !== undefined ? { citation: e.citation } : {}),
    });
  }
  return out;
}

export interface ExtractedQuote {
  /** Index of the paragraph (blank-line separated) the quote sits in. */
  paragraph: number;
  text: string;
  /** The parenthesised citation right after the quote, if any. */
  citation?: string;
}

// Letters plus combining marks (niqqud), so ל״יֹדֵעַ reads as one word.
const isLetter = (c: string | undefined): boolean => !!c && /[\p{L}\p{M}]/u.test(c);

/** Hebrew prefix letters that may stand before an opening quote mark: ש״כל, ה״דיבור, וה״אמירה. */
const PREFIX_WORD = /^ו?ש?[הבלמכ]?$/;

/**
 * A ״ or " inside a word is gershayim (הרמב״ם, חז״ל, חז״ליים, מו״נ, כ״ה), not a quote mark, unless the letters
 * before it are only a Hebrew prefix (ש״כל אמירה…), which opens a quote. One letter after it is always an
 * abbreviation or a numeral (ב״ה).
 */
function isGershayim(s: string, i: number): boolean {
  let k = i;
  while (k > 0 && isLetter(s[k - 1])) k--;
  const before = s.slice(k, i).replace(/\p{M}/gu, "");
  if (!before) return false;
  let j = i + 1;
  while (j < s.length && isLetter(s[j])) j++;
  const after = s.slice(i + 1, j).replace(/\p{M}/gu, "").length;
  if (after === 0) return false; // a closing mark
  if (after === 1) return true;
  return !PREFIX_WORD.test(before); // after a bare prefix it opens a quote
}

/** Inline quotes of one paragraph: ״…״ and "…" (gershayim skipped) and “…”. */
function inlineQuotes(para: string): Array<{ text: string; citation?: string }> {
  const out: Array<{ text: string; citation?: string }> = [];
  let open: { mark: string; at: number } | undefined;
  for (let i = 0; i < para.length; i++) {
    const c = para[i];
    if (c === "“" && !open) open = { mark: "”", at: i };
    else if (c === "”" && open?.mark === "”") {
      out.push(closeQuote(para, open.at, i));
      open = undefined;
    } else if ((c === "״" || c === '"') && !isGershayim(para, i)) {
      if (open && open.mark === c) {
        out.push(closeQuote(para, open.at, i));
        open = undefined;
      } else if (!open) open = { mark: c, at: i };
    }
  }
  return out;
}

function closeQuote(para: string, openAt: number, closeAt: number): { text: string; citation?: string } {
  const cite = para.slice(closeAt + 1).match(/^\s*\(([^)\n]+)\)/);
  return { text: para.slice(openAt + 1, closeAt).trim(), citation: cite?.[1].trim() };
}

/** Quotes in a Markdown draft: ״…״, “…”, "…" and "> " block quotes. Single-word scare quotes are skipped. */
export function extractQuotes(markdown: string): ExtractedQuote[] {
  const out: ExtractedQuote[] = [];
  splitParagraphs(markdown).forEach((para, paragraph) => {
    if (para.startsWith(">")) {
      const body = para.replace(/^>\s?/gm, "").trim();
      const m = body.match(/^([\s\S]*?)\s*\(([^)\n]+)\)\s*$/);
      out.push({ paragraph, text: (m ? m[1] : body).trim(), citation: m ? m[2].trim() : undefined });
      return;
    }
    for (const q of inlineQuotes(para)) {
      if (normalizeHebrew(q.text, { niqqud: false }).split(" ").length < 2) continue;
      out.push({ paragraph, ...q });
    }
  });
  return out;
}

export const splitParagraphs = (markdown: string): string[] =>
  markdown
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
