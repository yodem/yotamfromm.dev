// E2: gather candidate sources for an accepted topic, automatically and read only.
//   Trove   — the `trove` CLI with --no-session, personal account only, private books excluded.
//   Sefaria — the public API: search, then the text of each hit (the quote checker's own fetch path).
//   Web     — Exa's HTTP search API with EXA_API_KEY from the environment; a stub when it is unset.
//   Repos   — Yotam's public, non-fork GitHub repos through `gh api` (README only).
// Every candidate quote is cut verbatim from the fetched text and re-checked with the existing quote checker;
// only "match" survives. Sources are deduped, capped per adapter and per run, and nothing private is kept.
// Value imports stay out of this file (Node's type stripping cannot resolve them): the CLI injects the
// quote checker, the exec and the HTTP functions, and the tests inject recorded fixtures.
import type {
  AdapterReport,
  GatheredQuote,
  GatheredSource,
  HttpInit,
  ResearchCaps,
  ResearchDeps,
  ResearchMode,
  ResearchTopic,
  SourceKind,
  SourcesFile,
} from "./types";

export const DEFAULT_CAPS: ResearchCaps = {
  perAdapter: { trove: 4, sefaria: 6, web: 5, repo: 3 },
  totalSources: 16,
  quotesPerSource: 3,
  quoteWords: { min: 4, max: 40 },
  maxRequests: 40,
  exaCalls: 1,
  troveBooks: 3,
  trovePagesPerBook: 2,
  summaryChars: 280,
  passageChars: 600,
  timeoutMs: 20_000,
};

/** Which adapters run for each mode (and in this order). */
export const ADAPTERS_BY_MODE: Record<ResearchMode, SourceKind[]> = {
  philosopher: ["sefaria", "trove", "web"],
  developer: ["repo", "trove", "web"],
  together: ["sefaria", "trove", "repo", "web"],
};

export const GITHUB_OWNER_DEFAULT = "yodem";

// ---------------------------------------------------------------------------------------------- privacy

/**
 * Trove books that are private or not source material: journals, archives and way-of-work notes, Sefaria work
 * material (kept apart from the personal library), test books, corpora, benchmarks and voice profiles.
 */
export const TROVE_EXCLUDE: RegExp[] = [
  /journal/i,
  /archive/i,
  /way of work/i,
  /\bWoW\b/,
  /^Sefaria\b/i,
  /Sefaria Knowledge/i,
  /\btest\b/i,
  /corpus/i,
  /bench/i,
  /bake-off/i,
  /voice profile/i,
  /יומן/,
];

/** Sites whose text is behind a paywall: the source may be listed, its text is not copied. */
export const PAYWALLED_HOSTS = [
  "jstor.org",
  "haaretz.co.il",
  "haaretz.com",
  "themarker.com",
  "nytimes.com",
  "wsj.com",
  "ft.com",
  "economist.com",
  "newyorker.com",
  "theatlantic.com",
  "muse.jhu.edu",
  "tandfonline.com",
  "springer.com",
  "link.springer.com",
  "sciencedirect.com",
  "cambridge.org",
  "oup.com",
  "academic.oup.com",
  "brill.com",
  "degruyter.com",
  "wiley.com",
  "onlinelibrary.wiley.com",
];

/** Hosts that are private by nature (documents, drives, notes, local machines). Dropped entirely. */
const PRIVATE_HOSTS = [
  "docs.google.com",
  "drive.google.com",
  "notion.so",
  "notion.site",
  "dropbox.com",
  "onedrive.live.com",
  "sharepoint.com",
  "slack.com",
  "mail.google.com",
  "localhost",
];
const SECRET_QUERY = /^(token|key|api[_-]?key|access[_-]?token|sig|signature|auth|password|session|code)$/i;

/** Text that must never be copied into a run: e-mail addresses, phone numbers, key-like strings. */
const PRIVATE_TEXT: RegExp[] = [
  /[\w.+-]+@[\w-]+\.[\w.-]+/,
  /(?:\+?972|0)[-\s]?5\d[-\s]?\d{3}[-\s]?\d{4}/,
  /\b(?:sk|pk|ghp|gho|ghs|xox[abp])[-_][A-Za-z0-9_-]{12,}/,
  /\b[A-Za-z0-9_-]{32,}\b/,
];
export const hasPrivateText = (s: string): boolean => PRIVATE_TEXT.some((r) => r.test(s));
/**
 * For URLs and refs: the same e-mail, phone and key-prefix patterns, without the bare 32-character run (a long
 * URL slug such as the-philosophy-of-hegel-and-kierkegaard would trip it). canonicalUrl already drops secret params.
 */
export const hasPrivateRef = (s: string): boolean => PRIVATE_TEXT.slice(0, 3).some((r) => r.test(s));
/** The first candidate with no private text, or "" (a summary is never built from a private field). */
const firstClean = (...xs: Array<string | null | undefined>): string => xs.find((x): x is string => !!x && !hasPrivateText(x)) ?? "";

const hostMatches = (host: string, list: string[]): boolean =>
  list.some((h) => host === h || host.endsWith(`.${h}`));

export function isTroveBookAllowed(book: { title?: string | null; shelves?: Array<{ name?: string }> }): boolean {
  const names = [book.title ?? "", ...(book.shelves ?? []).map((s) => s.name ?? "")];
  return !names.some((n) => TROVE_EXCLUDE.some((r) => r.test(n)));
}

/** Canonical form of a URL for dedupe; null when it is not a public https/http page or carries a secret. */
export function canonicalUrl(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (u.username || u.password) return null;
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  if (hostMatches(host, PRIVATE_HOSTS)) return null;
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(host) || host.includes(":") || !host.includes(".")) return null;
  for (const k of [...u.searchParams.keys()]) {
    if (SECRET_QUERY.test(k)) return null;
    if (/^(utm_|fbclid$|gclid$|ref$|ref_src$|mc_)/i.test(k)) u.searchParams.delete(k);
  }
  u.hash = "";
  u.hostname = host;
  u.protocol = "https:";
  if (u.pathname !== "/") u.pathname = u.pathname.replace(/\/+$/, "") || "/";
  return u.toString();
}

export const isPaywalled = (url: string): boolean => {
  try {
    return hostMatches(new URL(url).hostname.toLowerCase().replace(/^www\./, ""), PAYWALLED_HOSTS);
  } catch {
    return false;
  }
};

/** A Sefaria licence that allows copying a short quote (CC or public domain); otherwise quotes are withheld. */
export const isFreeLicense = (license: string | undefined): boolean =>
  !license || /^(CC|Public Domain)/i.test(license.trim()) || /creative commons|public domain/i.test(license);

// ----------------------------------------------------------------------------------------- text helpers

const CANTILLATION = /[֑-ֽ֯׀׃׆]/g;
const HEBREW_NIQQUD = /[ְ-ׇּׁׂׅׄ]/;
const HEBREW_PREFIXES = /^[ובלמשהכ]{0,2}$/;
const STOPWORDS = new Set(
  (
    "של את על עם אל גם כי אם או לא זה זו זאת הוא היא הם הן אני אנחנו מה מי כל בין אשר כמו יותר " +
    "the a an of and or in on to for with by from is are be as at this that it its how why what"
  ).split(" "),
);

/** Strip a README / Markdown to the plain text a reader sees (link targets, code and HTML dropped). */
export function markdownToText(md: string): string {
  return md
    .replace(/\r\n/g, "\n")
    .replace(/```[\s\S]*?```/g, "\n\n")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/(\*\*|__|\*|_)(?=\S)([^*_\n]+?)\1/g, "$2")
    .replace(/[ \t]+/g, " ")
    .trim();
}

const stripSefariaHtml = (s: string): string =>
  s
    .replace(/<(sup|i)\b[^>]*class="[^"]*footnote[^"]*"[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&thinsp;/g, " ")
    .replace(/\{[ספ]\}/g, " ");

/** Plain one-line text, cut at a word boundary to `max` characters. */
export function clip(s: string, max: number): string {
  const t = s.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const sp = cut.lastIndexOf(" ");
  return `${(sp > max * 0.6 ? cut.slice(0, sp) : cut).trim()}…`;
}

/** Search terms of a topic: words of its queries without niqqud, stopwords or one-letter tokens. */
export function termsOf(queries: string[], normalize: (s: string, o?: { niqqud?: boolean }) => string): string[] {
  const out = new Set<string>();
  for (const q of queries) {
    for (const w of normalize(q, { niqqud: false }).toLowerCase().split(" ")) {
      if (w.length >= 2 && !STOPWORDS.has(w)) out.add(w);
    }
  }
  return [...out];
}

/** Does a normalised word carry the term (whole word, after up to two Hebrew prefix letters, or a Latin stem)? */
export function wordHasTerm(word: string, term: string): boolean {
  if (word === term) return true;
  if (/^[a-z0-9]/.test(term)) return word.startsWith(term) && word.length - term.length <= 3;
  return word.endsWith(term) && HEBREW_PREFIXES.test(word.slice(0, word.length - term.length));
}

export function countTerms(text: string, terms: string[], normalize: (s: string, o?: { niqqud?: boolean }) => string): number {
  const words = normalize(text, { niqqud: false }).toLowerCase().split(" ");
  let n = 0;
  for (const t of terms) if (words.some((w) => wordHasTerm(w, t))) n++;
  return n;
}

/** Sentences of a text (Hebrew sof pasuq, Latin stops, and blank lines end a sentence). */
export function sentencesOf(text: string): string[] {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/([^\n])\n(?!\n)/g, "$1 ")
    .split(/(?<=[׃.!?])\s+|\n{2,}/)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

/**
 * Candidate quotes from a source text: sentences that carry a topic term, cut to the word caps, with
 * cantillation dropped (Yotam quotes without te'amim). Each is re-checked with the quote checker against the
 * full source text, and only a word-for-word "match" is kept.
 */
export function candidateQuotes(
  sourceText: string,
  terms: string[],
  caps: Pick<ResearchCaps, "quotesPerSource" | "quoteWords" | "passageChars">,
  quotes: ResearchDeps["quotes"],
): GatheredQuote[] {
  if (!terms.length) return [];
  const sentences = sentencesOf(sourceText);
  const out: GatheredQuote[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < sentences.length && out.length < caps.quotesPerSource; i++) {
    let words = sentences[i].replace(CANTILLATION, "").split(" ").filter(Boolean);
    // A pointed text numbers its verses with bare letters (ד, טז): drop a leading unpointed numeral.
    if (words.length > 1 && HEBREW_NIQQUD.test(sentences[i]) && /^[א-ת]{1,3}$/.test(words[0])) {
      words = words.slice(1);
    }
    while (words.length && /^#+$|^[-–—*•]$/.test(words[0])) words = words.slice(1);
    const norm = words.map((w) => quotes.normalizeHebrew(w, { niqqud: false }).toLowerCase());
    const hit = norm.findIndex((w) => w.split(" ").some((x) => terms.some((t) => wordHasTerm(x, t))));
    if (hit === -1) continue;
    if (words.length > caps.quoteWords.max) {
      const start = Math.max(0, Math.min(hit - Math.floor(caps.quoteWords.max / 3), words.length - caps.quoteWords.max));
      words = words.slice(start, start + caps.quoteWords.max);
    }
    if (words.length < caps.quoteWords.min) continue;
    const text = words.join(" ").trim();
    if (hasPrivateText(text)) continue;
    const key = quotes.normalizeHebrew(text, { niqqud: false });
    if (!key || seen.has(key)) continue;
    const r = quotes.checkQuote(text, sourceText);
    if (r.status !== "match") continue;
    seen.add(key);
    out.push({ text, status: "match", verified: true, passage: passageAround(sentences, i, text, caps.passageChars) });
  }
  return out;
}

/** The quote's sentence, with its neighbours while they fit; always contains the quote whole. */
function passageAround(sentences: string[], i: number, quote: string, max: number): string {
  const clean = (s: string) => s.replace(CANTILLATION, "");
  let p = clean(sentences[i]);
  if (p.length > max) return quote;
  const prev = i > 0 ? clean(sentences[i - 1]) : "";
  // Security review (2026-10-24): a neighbour sentence is checked for private text before it is added, and so is the
  // final passage; anything private falls back to the bare (already checked) quote.
  if (hasPrivateText(p)) return quote;
  if (prev && !hasPrivateText(prev) && prev.length + p.length + 1 <= max) p = `${prev} ${p}`;
  const next = i + 1 < sentences.length ? clean(sentences[i + 1]) : "";
  if (next && !hasPrivateText(next) && next.length + p.length + 1 <= max) p = `${p} ${next}`;
  return hasPrivateText(p) ? quote : p;
}

// ----------------------------------------------------------------------------------------- run context

export class BudgetExceeded extends Error {
  constructor() {
    super("request cap reached for this run");
  }
}

interface Ctx {
  deps: ResearchDeps;
  caps: ResearchCaps;
  terms: string[];
  termsEn: string[];
  used: number;
  exaUsed: number;
  take: () => void;
}

const json = (s: string): unknown => {
  try {
    return JSON.parse(s);
  } catch {
    return undefined;
  }
};

// The Trove CLI exits 1 with "Too many requests" when throttled. Retry that, and only that, here (the one retry
// layer for CLI calls): at most 3 attempts, doubling backoff with jitter. One budget unit per logical call.
const RATE_LIMITED = /too many requests/i;

async function run(ctx: Ctx, cmd: string, args: string[]): Promise<unknown> {
  ctx.take();
  const sleep = ctx.deps.sleep ?? ((ms: number) => new Promise<void>((res) => setTimeout(res, ms)));
  let r = await ctx.deps.exec(cmd, args);
  for (let i = 1; i < 3 && cmd === "trove" && r.code !== 0 && RATE_LIMITED.test(`${r.stderr ?? ""}${r.stdout ?? ""}`); i++) {
    await sleep(Math.round(1000 * 2 ** (i - 1) * (1 + Math.random())));
    r = await ctx.deps.exec(cmd, args);
  }
  if (r.code !== 0) throw new Error(`${cmd} ${args.filter((a) => !a.startsWith("--")).slice(0, 3).join(" ")} failed (exit ${r.code})${r.stderr ? `: ${String(r.stderr).slice(0, 200)}` : ""}`);
  const body = json(r.stdout);
  if (body === undefined) throw new Error(`${cmd} ${args.slice(0, 3).join(" ")}: output is not JSON`);
  return body;
}

async function httpJson(ctx: Ctx, url: string, init?: HttpInit): Promise<unknown> {
  ctx.take();
  const res = await ctx.deps.http(url, init);
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${new URL(url).hostname}`);
  return res.json();
}

const isoDate = (s: unknown): string | null => {
  if (typeof s !== "string" || !s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
};

// ---------------------------------------------------------------------------------------------- Trove

interface TroveBook {
  id: string;
  title: string;
  description?: string | null;
  updatedAt?: string;
  shelves?: Array<{ name?: string }>;
}
interface TroveTocEntry {
  title: string;
  page: number;
  level?: number;
}

export async function gatherTrove(topic: ResearchTopic, ctx: Ctx): Promise<{ sources: GatheredSource[]; note?: string }> {
  const T = ["--no-session", "--json"];
  const who = (await run(ctx, "trove", [...T, "auth", "whoami"])) as { emailKind?: string };
  if (who?.emailKind !== "personal") return { sources: [], note: "not signed in to the personal Trove account" };

  const list = ((await run(ctx, "trove", [...T, "items", "list"])) as { items?: TroveBook[] })?.items ?? [];
  const allowed = list.filter((b) => b?.id && isTroveBookAllowed(b));
  if (!allowed.length) return { sources: [], note: "no eligible books" };
  const terms = [...new Set([...ctx.terms, ...ctx.termsEn])];
  const norm = ctx.deps.quotes.normalizeHebrew;

  // `trove items toc` refuses more than 50 ids per call (HTTP 400), so ask in batches.
  const TOC_BATCH = 50;
  const tocs: Array<{ id: string; toc?: TroveTocEntry[] }> = [];
  for (let i = 0; i < allowed.length; i += TOC_BATCH) {
    const ids = allowed.slice(i, i + TOC_BATCH).map((b) => b.id).join(",");
    const res = (await run(ctx, "trove", [...T, "items", "toc", ids])) as {
      items?: Array<{ id: string; toc?: TroveTocEntry[] }>;
    };
    tocs.push(...(res?.items ?? []));
  }
  const tocById = new Map(tocs.map((t) => [t.id, t.toc ?? []]));

  const ranked = allowed
    .map((b) => {
      const head = countTerms(`${b.title} ${b.description ?? ""}`, terms, norm);
      // A deeper (more specific) entry wins a tie: "Numbers 24 - Balaam's oracles" over "Numbers".
      const pages = new Map<number, { score: number; level: number; title: string }>();
      for (const e of tocById.get(b.id) ?? []) {
        const s = countTerms(e.title, terms, norm);
        const level = Number(e.level ?? 1);
        if (s > 0 && Number.isInteger(e.page)) {
          const cur = pages.get(e.page);
          if (!cur || s > cur.score || (s === cur.score && level > cur.level)) pages.set(e.page, { score: s, level, title: e.title });
        }
      }
      const top = [...pages.entries()].sort(
        (a, b2) => b2[1].score - a[1].score || b2[1].level - a[1].level || a[0] - b2[0],
      );
      return { book: b, score: head * 3 + (top[0]?.[1].score ?? 0), pages: top.slice(0, ctx.caps.trovePagesPerBook) };
    })
    .filter((r) => r.pages.length > 0 && r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, ctx.caps.troveBooks);

  const sources: GatheredSource[] = [];
  for (const r of ranked) {
    const nums = r.pages.map(([n]) => n);
    const read = (await run(ctx, "trove", [...T, "items", "read", r.book.id, "--pages", nums.join(",")])) as {
      items?: Array<{ pages?: Array<{ pageNum: number; content: string }>; updatedAt?: string }>;
    };
    const item = read?.items?.[0];
    for (const p of item?.pages ?? []) {
      if (sources.length >= ctx.caps.perAdapter.trove) break;
      const text = markdownToText(String(p.content ?? "").replace(/^#\s*PDF page \d+\s*$/gim, ""));
      const tocTitle = r.pages.find(([n]) => n === p.pageNum)?.[1].title ?? "";
      sources.push({
        id: `trove:${r.book.id}:p${p.pageNum}`,
        kind: "trove",
        ref: `${r.book.id}:p${p.pageNum}`,
        url: null,
        title: `${r.book.title}, עמ' ${p.pageNum}`,
        date: isoDate(item?.updatedAt ?? r.book.updatedAt),
        summary: clip(firstClean(tocTitle, r.book.description, r.book.title), ctx.caps.summaryChars),
        quotes: candidateQuotes(text, terms, ctx.caps, ctx.deps.quotes),
      });
    }
  }
  return { sources };
}

// ---------------------------------------------------------------------------------------------- Sefaria

export const SEFARIA_SEARCH_URL = "https://www.sefaria.org/api/search-wrapper/es8";

interface SefariaHit {
  _source?: { ref?: string; heRef?: string; categories?: string[]; exact?: string; comp_date?: number | string };
}

export async function gatherSefaria(topic: ResearchTopic, ctx: Ctx): Promise<{ sources: GatheredSource[]; note?: string }> {
  const query = topic.queries.join(" ").trim();
  if (!query) return { sources: [], note: "no Hebrew query" };
  const body = (await httpJson(ctx, SEFARIA_SEARCH_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query,
      type: "text",
      field: "naive_lemmatizer",
      size: ctx.caps.perAdapter.sefaria * 3,
      source_proj: true,
      slop: 10,
    }),
  })) as { hits?: { hits?: SefariaHit[] } };

  const refs: SefariaHit[] = [];
  const seen = new Set<string>();
  for (const h of body?.hits?.hits ?? []) {
    const ref = h._source?.ref?.trim();
    if (!ref || seen.has(ref.toLowerCase())) continue;
    seen.add(ref.toLowerCase());
    refs.push(h);
    if (refs.length >= ctx.caps.perAdapter.sefaria) break;
  }

  const sources: GatheredSource[] = [];
  for (const h of refs) {
    const s = h._source!;
    const ref = s.ref!.trim();
    let raw = "";
    let license: string | undefined;
    try {
      const textBody = (await httpJson(ctx, ctx.deps.quotes.sefariaUrl(ref))) as {
        versions?: Array<{ language?: string; license?: string }>;
      };
      raw = ctx.deps.quotes.sefariaTextFromResponse(textBody);
      const v = textBody?.versions?.find((x) => x.language === "he") ?? textBody?.versions?.[0];
      license = v?.license;
    } catch (e) {
      if (e instanceof BudgetExceeded) throw e;
      raw = "";
    }
    const free = isFreeLicense(license);
    const plain = stripSefariaHtml(raw || s.exact || "");
    sources.push({
      id: `sefaria:${ref.toLowerCase()}`,
      kind: "sefaria",
      ref,
      url: `https://www.sefaria.org/${encodeURIComponent(ref.replace(/ /g, "_"))}`,
      title: s.heRef ? `${s.heRef} (${ref})` : ref,
      date: s.comp_date !== undefined && s.comp_date !== null && s.comp_date !== "" ? String(s.comp_date) : null,
      summary: clip(firstClean(`${(s.categories ?? []).join(" / ")}${s.categories?.length ? ": " : ""}${plain.replace(CANTILLATION, "")}`), ctx.caps.summaryChars),
      // Quotes are cut from the text the checker itself fetches (tags dropped), never from the search snippet.
      quotes: raw && free ? candidateQuotes(stripSefariaHtml(raw), ctx.terms, ctx.caps, ctx.deps.quotes) : [],
      ...(license ? { license } : {}),
      ...(raw && !free ? { quotesWithheld: "license" as const } : {}),
    });
  }
  return { sources };
}

// -------------------------------------------------------------------------------------------------- Exa

export const EXA_SEARCH_URL = "https://api.exa.ai/search";

interface ExaResult {
  url?: string;
  title?: string;
  publishedDate?: string;
  text?: string;
  summary?: string;
  highlights?: string[];
}

export async function gatherWeb(topic: ResearchTopic, ctx: Ctx): Promise<{ sources: GatheredSource[]; note?: string; stub?: boolean }> {
  const key = ctx.deps.env.EXA_API_KEY;
  if (!key) return { sources: [], note: "EXA_API_KEY is not set: web search is a stub", stub: true };
  const queries = topic.queriesEn.length ? topic.queriesEn : topic.queries;
  const results: ExaResult[] = [];
  for (const q of queries.slice(0, ctx.caps.exaCalls)) {
    if (ctx.exaUsed >= ctx.caps.exaCalls) break;
    ctx.exaUsed++;
    let body: { results?: ExaResult[] };
    try {
      body = (await httpJson(ctx, EXA_SEARCH_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": key },
        body: JSON.stringify({
          query: q,
          type: "auto",
          numResults: ctx.caps.perAdapter.web * 2,
          contents: { text: { maxCharacters: 4000 }, highlights: { numSentences: 2 } },
        }),
      })) as { results?: ExaResult[] };
    } catch (e) {
      // Never let an error message carry the key.
      if (e instanceof BudgetExceeded) throw e;
      throw new Error(String((e as Error).message ?? e).split(key).join("[key]"));
    }
    results.push(...(body?.results ?? []));
  }
  const sources: GatheredSource[] = [];
  const seen = new Set<string>();
  for (const r of results) {
    if (sources.length >= ctx.caps.perAdapter.web) break;
    const url = r.url ? canonicalUrl(r.url) : null;
    if (!url || seen.has(url)) continue;
    seen.add(url);
    const text = String(r.text ?? "");
    const paywalled = isPaywalled(url);
    if (hasPrivateText(String(r.title ?? ""))) continue; // a private title: the source is skipped
    sources.push({
      id: `web:${url}`,
      kind: "web",
      ref: url,
      url,
      title: clip(r.title || url, 200),
      date: isoDate(r.publishedDate),
      // A paywalled source keeps bibliographic metadata only (title, URL, date): no content-derived summary.
      summary: paywalled ? "" : clip(firstClean(r.summary, r.highlights?.[0], text), ctx.caps.summaryChars),
      quotes: paywalled ? [] : candidateQuotes(text, [...new Set([...ctx.termsEn, ...ctx.terms])], ctx.caps, ctx.deps.quotes),
      ...(paywalled ? { quotesWithheld: "paywalled" as const } : {}),
    });
  }
  return { sources };
}

// ------------------------------------------------------------------------------------------------ repos

interface GhRepo {
  name: string;
  full_name: string;
  html_url: string;
  description?: string | null;
  private?: boolean;
  fork?: boolean;
  visibility?: string;
  pushed_at?: string;
  topics?: string[];
}

export async function gatherRepos(topic: ResearchTopic, ctx: Ctx): Promise<{ sources: GatheredSource[]; note?: string }> {
  const owner = ctx.deps.env.RESEARCH_GITHUB_OWNER || GITHUB_OWNER_DEFAULT;
  if (!/^[A-Za-z0-9-]+$/.test(owner)) return { sources: [], note: "bad GitHub owner" };
  // users/<owner>/repos lists public repos only; private and fork flags are checked again below.
  const repos = (await run(ctx, "gh", ["api", `users/${owner}/repos?per_page=100&type=owner&sort=pushed`])) as GhRepo[];
  const norm = ctx.deps.quotes.normalizeHebrew;
  const terms = [...new Set([...ctx.termsEn, ...ctx.terms])];
  const ranked = (Array.isArray(repos) ? repos : [])
    .filter((r) => r && r.private === false && r.fork === false && (r.visibility ?? "public") === "public")
    .filter((r) => r.full_name?.toLowerCase().startsWith(`${owner.toLowerCase()}/`))
    .map((r) => ({
      r,
      score: countTerms(`${r.name.replace(/[-_]/g, " ")} ${r.description ?? ""} ${(r.topics ?? []).join(" ")}`, terms, norm),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || String(b.r.pushed_at).localeCompare(String(a.r.pushed_at)))
    .slice(0, ctx.caps.perAdapter.repo);

  const sources: GatheredSource[] = [];
  for (const { r } of ranked) {
    let readme = "";
    let readmePath = "README.md";
    try {
      const body = (await run(ctx, "gh", ["api", `repos/${r.full_name}/readme`])) as {
        content?: string;
        encoding?: string;
        path?: string;
      };
      if (body?.encoding === "base64" && body.content) readme = Buffer.from(body.content, "base64").toString("utf8");
      if (body?.path) readmePath = body.path;
    } catch (e) {
      if (e instanceof BudgetExceeded) throw e;
    }
    const text = markdownToText(readme);
    const firstPara = text.split(/\n{2,}/).find((p) => p.split(" ").length >= 4) ?? "";
    sources.push({
      id: `repo:${r.full_name.toLowerCase()}`,
      kind: "repo",
      ref: `${r.full_name}:${readmePath}`,
      url: r.html_url,
      title: r.full_name,
      date: isoDate(r.pushed_at),
      summary: clip(firstClean(r.description, firstPara, r.name), ctx.caps.summaryChars),
      quotes: text ? candidateQuotes(text, terms, ctx.caps, ctx.deps.quotes) : [],
    });
  }
  return { sources };
}

// ----------------------------------------------------------------------------------------- orchestrator

const ADAPTERS: Record<SourceKind, (t: ResearchTopic, c: Ctx) => Promise<{ sources: GatheredSource[]; note?: string; stub?: boolean }>> = {
  trove: gatherTrove,
  sefaria: gatherSefaria,
  web: gatherWeb,
  repo: gatherRepos,
};

/** Dedupe by id and URL, drop quotes already kept by an earlier source, cap the whole file. */
export function dedupeSources(
  sources: GatheredSource[],
  totalCap: number,
  normalize: (s: string, o?: { niqqud?: boolean }) => string,
): GatheredSource[] {
  const ids = new Set<string>();
  const urls = new Set<string>();
  const quoteKeys = new Set<string>();
  const out: GatheredSource[] = [];
  for (const s of sources) {
    if (out.length >= totalCap) break;
    const url = s.url ? canonicalUrl(s.url) : null;
    if (ids.has(s.id) || (url && urls.has(url))) continue;
    ids.add(s.id);
    if (url) urls.add(url);
    const quotes = s.quotes.filter((q) => {
      const k = normalize(q.text, { niqqud: false });
      if (quoteKeys.has(k)) return false;
      quoteKeys.add(k);
      return true;
    });
    out.push({ ...s, quotes });
  }
  return out;
}

/**
 * The last privacy pass over every field that is persisted to sources.json (cross-harness review, 2026-10-24), so an
 * adapter that missed a check cannot leak: a private title, ref or URL drops the source; a private summary is
 * blanked; a quote with private text is dropped, and a private passage falls back to the (checked) quote.
 */
export function scrubSources(sources: GatheredSource[]): GatheredSource[] {
  const out: GatheredSource[] = [];
  for (const s of sources) {
    if (hasPrivateText(s.title) || hasPrivateRef(s.ref) || (s.url && hasPrivateRef(s.url)) || hasPrivateRef(s.id)) continue;
    if (s.date && hasPrivateText(s.date)) continue;
    const quotes = s.quotes
      .filter((q) => !hasPrivateText(q.text))
      .map((q) => (q.passage && hasPrivateText(q.passage) ? { ...q, passage: q.text } : q));
    out.push({ ...s, summary: hasPrivateText(s.summary) ? "" : s.summary, quotes });
  }
  return out;
}

export function mergeCaps(over?: Partial<ResearchCaps>): ResearchCaps {
  return {
    ...DEFAULT_CAPS,
    ...over,
    perAdapter: { ...DEFAULT_CAPS.perAdapter, ...(over?.perAdapter ?? {}) },
    quoteWords: { ...DEFAULT_CAPS.quoteWords, ...(over?.quoteWords ?? {}) },
  };
}

/** Gather the sources of one topic. Each adapter fails alone; the request cap stops every adapter. */
export async function gatherSources(topic: ResearchTopic, deps: ResearchDeps): Promise<SourcesFile> {
  const caps = mergeCaps(deps.caps);
  const ctx: Ctx = {
    deps,
    caps,
    terms: termsOf(topic.queries, deps.quotes.normalizeHebrew),
    termsEn: termsOf(topic.queriesEn, deps.quotes.normalizeHebrew),
    used: 0,
    exaUsed: 0,
    take() {
      if (this.used >= caps.maxRequests) throw new BudgetExceeded();
      this.used++;
    },
  };
  const kinds = ADAPTERS_BY_MODE[topic.mode].filter((k) => !deps.only || deps.only.includes(k));
  const adapters: Partial<Record<SourceKind, AdapterReport>> = {};
  const all: GatheredSource[] = [];
  for (const k of kinds) {
    try {
      const r = await ADAPTERS[k](topic, ctx);
      const kept = r.sources.slice(0, caps.perAdapter[k]);
      all.push(...kept);
      adapters[k] = { status: r.stub ? "stub" : r.note && !kept.length ? "skipped" : "ok", count: kept.length, ...(r.note ? { note: r.note } : {}) };
    } catch (e) {
      const msg = String((e as Error)?.message ?? e);
      const key = deps.env.EXA_API_KEY;
      adapters[k] = { status: "error", count: 0, note: key ? msg.split(key).join("[key]") : msg };
    }
  }
  const sources = dedupeSources(scrubSources(all), caps.totalSources, deps.quotes.normalizeHebrew);
  for (const k of kinds) if (adapters[k]) adapters[k]!.count = sources.filter((s) => s.kind === k).length;
  return {
    version: 1,
    slug: topic.slug,
    status: "draft",
    topic: { title: topic.title, mode: topic.mode, angle: topic.angle, queries: topic.queries, queriesEn: topic.queriesEn },
    gatheredAt: (deps.now ?? (() => new Date()))().toISOString(),
    caps,
    adapters,
    sources,
  };
}

/** Evidence entries for /content evidence (quote-check's input shape) from the kept quotes. */
export function toEvidenceEntries(file: SourcesFile): Array<{
  id: string;
  quote: string;
  source: { kind: "sefaria" | "trove" | "web"; ref: string; text?: string };
}> {
  const out: Array<{ id: string; quote: string; source: { kind: "sefaria" | "trove" | "web"; ref: string; text?: string } }> = [];
  for (const s of file.sources) {
    s.quotes.forEach((q, i) => {
      const id = `${s.id}#${i + 1}`;
      if (s.kind === "sefaria") out.push({ id, quote: q.text, source: { kind: "sefaria", ref: s.ref } });
      else out.push({ id, quote: q.text, source: { kind: s.kind === "trove" ? "trove" : "web", ref: s.ref, text: q.passage } });
    });
  }
  return out;
}
