// Developer (and together) fact check of the /content pipeline. Developer posts skip citation verification;
// instead every number in the draft must trace to an approved CV fact (web/content/cv-facts.json, owned by
// Phase 2; status "approved", or "published" in the CMS schema, counts) or to a repo excerpt the draft cites. Anything else is flagged, so no
// invented or disputed figure reaches a draft unmarked. Claims without numbers are listed for the model-side
// check in /content cite-check; this file only does what code can decide.

export interface ApprovedFact {
  id: string;
  text: string;
}

export interface RepoExcerpt {
  /** "yodem/<repo>/<path>" or a commit URL. */
  ref: string;
  text: string;
}

export type ClaimKind = "percent" | "multiplier" | "count";

export interface Claim {
  value: string;
  /** The sentence the number sits in. */
  context: string;
  /** What the number measures: a percentage, a multiplier (פי 3, 2.6×, 3 times) or a count of something. */
  kind: ClaimKind;
  /** For a count, the word right after the number ("מהנדסים" in "40 מהנדסים"); absent when there is none. */
  noun?: string;
}

export interface FactCheckResult {
  unverified: Claim[];
  verified: Array<Claim & { by: string }>;
}

/**
 * Approved facts from a parsed cv-facts.json. The file may be absent or its shape may still change (Phase 2
 * owns it), so this accepts `{facts: [...]}` or a bare array and keeps only entries with status "approved" or "published".
 */
export function loadApprovedFacts(json: unknown): ApprovedFact[] {
  const list = Array.isArray(json) ? json : (json as { facts?: unknown } | null | undefined)?.facts;
  if (!Array.isArray(list)) return [];
  return list
    .filter((f): f is { id: unknown; text: unknown; status: unknown } => !!f && typeof f === "object")
    .filter((f) => (f.status === "approved" || f.status === "published") && typeof f.text === "string")
    .map((f, i) => ({ id: typeof f.id === "string" ? f.id : `fact-${i}`, text: f.text as string }));
}

const NUMBER = /(?<![\p{L}\d.])(\d+(?:[.,]\d+)?)(\s?%)?/gu;

// Citations. A parenthetical is dropped whole only when it parses as one: comma-separated source parts (no digits,
// no count noun from NOUNS) followed by locator parts, with a structural signal that it is a reference (a page
// marker, "שם", two source parts, a Hebrew numeral, a chapter:verse or a range, or two locators):
// (בן מימון, מורה נבוכים, עמ' 184), (אתיקה ניקומאכית, ב, 1), (Guide, p. 12), (שם, 184), (בראשית 12:3).
// Anything else fails closed: "(מהנדסים, 40)" or a bare "(בראשית, 12)" keeps its number, so it is checked.
// Outside such a parenthetical only the page locator itself ("עמ' 12") is dropped, never its neighbours.
const PAGE_REF = /(?:עמ['׳]|(?<!\p{L})pp?\.)\s*\d+(?:\s*[-–]\s*\d+)?/gu;
const PAGE_LOC = /^(?:עמ['׳]|pp?\.)\s*\d+(?:\s*[-–]\s*\d+)?$/u;
const DIGIT_LOC = /^(?:\d+(?::\d+){1,2}|\d+\s*[-–]\s*\d+)$/u;
const BARE_LOC = /^\d+$/;
const GEMATRIA: Record<string, number> = Object.fromEntries(
  [..."אבגדהוזחטיכלמנסעפצקרשת"].map((c, i) => [c, i < 10 ? i + 1 : i < 19 ? (i - 8) * 10 : (i - 17) * 100]),
);
Object.assign(GEMATRIA, { ך: 20, ם: 40, ן: 50, ף: 80, ץ: 90 });
/** A Hebrew numeral (א, יט, קפד, ג׳, ט״ו): 1-3 letters in non-ascending value; `marked` requires a geresh/gershayim. */
function hebrewNumeral(p: string, marked: boolean): boolean {
  const m = /^([א-ת]{1,3}?)(?:['׳"״]([א-ת])|(['׳]))?$/u.exec(p);
  if (!m || (marked && !m[2] && !m[3])) return false;
  const vals = [...(m[1] + (m[2] ?? ""))].map((c) => GEMATRIA[c]);
  return vals.length <= 3 && vals.every((v, i) => i === 0 || v <= vals[i - 1] || (v === 6 || v === 7) && vals[i - 1] === 9);
}
/** A structured locator: chapter:verse, a range, or a Hebrew numeral (standalone parts only, unless marked). */
const structLoc = (p: string, standalone: boolean): boolean => DIGIT_LOC.test(p) || hebrewNumeral(p, !standalone);
const isLocator = (p: string): boolean => PAGE_LOC.test(p) || structLoc(p, true) || BARE_LOC.test(p);

function isCitation(inner: string): boolean {
  if (/[%×]/.test(inner)) return false;
  const parts = inner.split(",").map((p) => p.trim());
  if (parts.some((p) => p === "")) return false;
  const sources: string[] = [];
  const locators: string[] = [];
  for (const part of parts) {
    if (sources.length > 0 && isLocator(part)) {
      locators.push(part);
      continue;
    }
    if (locators.length > 0) return false; // a source part after a locator: not a reference shape
    // A source part may end in its own locator, but only an unambiguous one: "בראשית 12:3", "משלי 3-5" or a
    // marked numeral "פרקי אבות ה׳". An unmarked short word is not one: "(בסך הכל, 40)" is prose, not a reference.
    const m = /^(.*\S)\s+(\S+)$/u.exec(part);
    if (m && !/\d/.test(m[1]) && (DIGIT_LOC.test(m[2]) || hebrewNumeral(m[2], true))) {
      sources.push(m[1]);
      locators.push(m[2]);
    } else sources.push(part);
  }
  if (sources.length === 0 || locators.length === 0) return false;
  for (const s of sources) {
    if (/\d/.test(s)) return false;
    if ([...s.matchAll(WORD)].some((w) => stripMarks(w[0]) in NOUNS)) return false;
  }
  return (
    locators.some((l) => PAGE_LOC.test(l) || structLoc(l, true)) ||
    stripMarks(sources[0]) === "שם" ||
    sources.length >= 2 ||
    locators.length >= 2
  );
}

const stripCitations = (text: string): string =>
  text.replace(/\(([^()]*)\)/g, (all, inner: string) => (isCitation(inner) ? " " : all)).replace(PAGE_REF, " ");

const WORD = /[\p{L}\p{M}]+/gu;
const stripMarks = (w: string): string => w.normalize("NFC").replace(/\p{M}/gu, "").toLowerCase();

/** Words right before and after position [start, end) of `text`, niqqud stripped, lower case. */
function around(text: string, start: number, end: number, after: number): { before?: string; next: string[]; rest: string } {
  const head = text.slice(0, start);
  const rest = text.slice(end);
  const before = [...head.matchAll(WORD)].pop()?.[0];
  // The words after the number, up to the first punctuation mark: "headcount 40, tests 12" gives 40 no noun.
  const clause = rest.split(/[.,;:!?()]/)[0];
  const next = [...clause.matchAll(WORD)].slice(0, after).map((m) => stripMarks(m[0]));
  return { before: before && stripMarks(before), next, rest };
}

const PERCENT_WORDS = new Set(["אחוז", "אחוזים", "percent"]);
const MULTIPLIER_AFTER = new Set(["times", "fold"]);

/** Kind of the number at [start, end): "%"/אחוז → percent; פי before or ×/x/times after → multiplier. */
function kindAt(text: string, start: number, end: number, percentSign: boolean): { kind: ClaimKind; next: string[] } {
  const { before, next, rest } = around(text, start, end, 3);
  if (percentSign || PERCENT_WORDS.has(next[0] ?? "")) return { kind: "percent", next };
  if (before === "פי" || /^\s?[×x](?![\p{L}])/u.test(rest) || MULTIPLIER_AFTER.has(next[0] ?? "")) return { kind: "multiplier", next };
  return { kind: "count", next };
}

/**
 * A closed lexicon of count nouns, Hebrew and English, to one canonical word, so "47 בדיקות" in a Hebrew draft
 * binds to "47 tests" in an English README. A noun not listed here matches only the same word in the source.
 */
const NOUNS: Record<string, string> = Object.fromEntries(
  (
    [
      ["test", "בדיקה בדיקות tests"],
      ["trial", "ניסוי ניסויים trials experiment experiments"],
      ["engineer", "מהנדס מהנדסים מהנדסות engineers developer developers מפתח מפתחים"],
      ["user", "משתמש משתמשים users"],
      ["line", "שורה שורות lines"],
      ["file", "קובץ קבצים files"],
      ["day", "יום ימים days"],
      ["week", "שבוע שבועות weeks"],
      ["month", "חודש חודשים months"],
      ["year", "שנה שנים years"],
      ["hour", "שעה שעות hours"],
      ["minute", "דקה דקות minutes"],
      ["second", "שנייה שניות seconds"],
      ["project", "פרויקט פרויקטים projects"],
      ["repo", "מאגר מאגרים ריפו repos repository repositories"],
      ["plugin", "תוסף תוספים פלאגין פלאגינים plugins"],
      ["tool", "כלי כלים tools"],
      ["agent", "סוכן סוכנים agents"],
      ["commit", "קומיט קומיטים commits"],
      ["version", "גרסה גרסאות versions"],
      ["book", "ספר ספרים books"],
      ["article", "מאמר מאמרים articles"],
      ["post", "פוסט פוסטים posts"],
      ["page", "עמוד עמודים pages"],
      ["person", "איש אנשים people persons"],
    ] as const
  ).flatMap(([canon, forms]) => [[canon, canon], ...forms.split(" ").map((f) => [f, canon])]),
);
const canonNoun = (w: string): string => NOUNS[w] ?? w;

/**
 * Numbers, percentages and multipliers in prose, each with its kind and (for a count) the noun after it.
 * Skipped: code, ISO dates, URLs, citation page numbers, list markers, numbered headings and footnote references.
 */
export function extractClaims(markdown: string): Claim[] {
  const cleaned = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`\n]*`/g, " ")
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, " ")
    .replace(/https?:\/\/\S+/g, " ");
  const prose = stripCitations(cleaned)
    .replace(/\[\^[^\]]+\]:?/g, " ")
    .replace(/^(\s*#{1,6}\s*)?\s*\d+[.)]\s/gm, " ");
  const out: Claim[] = [];
  for (const sentence of prose.split(/(?<=[.!?:])\s+|\n+/)) {
    for (const m of sentence.matchAll(NUMBER)) {
      const start = m.index ?? 0;
      const { kind, next } = kindAt(sentence, start, start + m[0].length, !!m[2]);
      const claim: Claim = { value: m[1] + (m[2] ? "%" : ""), context: sentence.trim(), kind };
      // The noun must follow the number directly (only spaces or a hyphen between), or the count is unbound.
      if (kind === "count" && next[0] && /^[\s-]*[\p{L}\p{M}]/u.test(sentence.slice(start + m[0].length))) claim.noun = next[0];
      out.push(claim);
    }
  }
  return out;
}

interface SourceNumber {
  n: string;
  kind: ClaimKind;
  /** The one noun the number counts: the first known noun in the next three words, else the first word. */
  noun?: string;
}

const numbersIn = (text: string): SourceNumber[] =>
  [...text.matchAll(NUMBER)].map((m) => {
    const start = m.index ?? 0;
    const { kind, next } = kindAt(text, start, start + m[0].length, !!m[2]);
    const known = next.find((w) => w in NOUNS);
    return { n: m[1].replace(",", "."), kind, noun: (known ?? next[0]) && canonNoun(known ?? next[0]) };
  });

/**
 * A claim is verified by a source only when the source states the same number with the same kind; a count must
 * also count the same thing: the source number's one noun is the first lexicon noun within the three words after
 * it, before any punctuation ("2 pre-registered trials" binds "2 ניסויים"; "40 engineers wrote tests" does not
 * bind "40 בדיקות").
 * A count with no noun is ambiguous and never verified; nothing is matched on the number alone.
 */
const supports = (c: Claim, s: SourceNumber, n: string): boolean => {
  if (s.n !== n || s.kind !== c.kind) return false;
  if (c.kind !== "count") return true;
  return c.noun !== undefined && s.noun !== undefined && s.noun === canonNoun(c.noun);
};

export function checkDeveloperFacts(markdown: string, facts: ApprovedFact[], repos: RepoExcerpt[]): FactCheckResult {
  const sources = [
    ...facts.map((f) => ({ by: `cv-fact:${f.id}`, nums: numbersIn(f.text) })),
    ...repos.map((r) => ({ by: `repo:${r.ref}`, nums: numbersIn(r.text) })),
  ];
  const result: FactCheckResult = { unverified: [], verified: [] };
  for (const c of extractClaims(markdown)) {
    const n = c.value.replace("%", "").replace(",", ".");
    const hit = sources.find((s) => s.nums.some((x) => supports(c, x, n)));
    if (hit) result.verified.push({ ...c, by: hit.by });
    else result.unverified.push(c);
  }
  return result;
}
