// The site search itself: pure, no DOM, no fetch, so it runs in a Web Worker, on the page and in tests.
// Matching, folding and attached prefixes come from normalize.ts. No regular expression is built from a query.
import { matchToken, queryTokens, stripMarks, tokenize, type Token } from "./normalize";

export type Mode = "developer" | "together" | "philosopher";

/** One published piece as meta.json carries it. */
export interface Facts {
  mode: Mode;
  slug: string;
  url: string;
  title: string;
  summary: string;
  tags: string[];
  series?: { he: string; en: string };
  type: "post" | "article" | "study" | "project";
  lang: "he" | "en";
  /** The creation day, YYYY-MM-DD; approx: a reader sees month and year only. */
  created: string;
  approx?: boolean;
  cover?: string;
}
export interface MetaFile { v: 1; pieces: Facts[] }
export interface TextFile { v: 1; text: Record<string, string> }
export const pieceId = (p: Pick<Facts, "mode" | "slug">): string => `${p.mode}/${p.slug}`;

/** [start, end) offsets into the string the range belongs to. */
export type Range = [number, number];
export interface Passage {
  /** A cut of the piece's text or summary, as written (points included). */
  text: string;
  from: "text" | "summary";
  /** Matches, as offsets into `text`. */
  ranges: Range[];
  /** The passage starts inside a sentence / stops before the end: show an ellipsis. */
  cutStart: boolean;
  cutEnd: boolean;
}
export interface Hit {
  piece: Facts;
  score: number;
  /** How many places in the body match; 0 while the text has not arrived. */
  places: number;
  /** Offsets into piece.title. */
  titleRanges: Range[];
  /** The tags and series holding a query word found nowhere else: without them nothing shown says why. */
  labels?: { text: string; ranges: Range[] }[];
  passage: Passage;
}
export interface Found {
  hits: Hit[];
  /** No piece has every word; these have some of them. */
  relaxed: boolean;
  /** Only when nothing was found: the query with one letter put right. */
  suggestion?: string;
}

export const MAX_QUERY = 200;
export const MAX_WORDS = 8;
const PASSAGE = 190;
const WEIGHT = { title: 10, label: 6, summary: 4, body: 3 };

interface Field { toks: Token[]; words: Map<string, number[]> }
interface Ready { piece: Facts; title: Field; label: Field; summary: Field; text: string; body?: Field }

const field = (s: string): Field => {
  const toks = tokenize(s);
  const words = new Map<string, number[]>();
  toks.forEach((t, i) => {
    const at = words.get(t.norm);
    if (at) at.push(i);
    else words.set(t.norm, [i]);
  });
  return { toks, words };
};

/** A string cut into matched and unmatched runs, for <mark>. */
export function splitHits(text: string, ranges: Range[]): { text: string; hit: boolean }[] {
  const out: { text: string; hit: boolean }[] = [];
  let at = 0;
  for (const [a, b] of [...ranges].sort((x, y) => x[0] - y[0])) {
    if (a < at) continue;
    if (a > at) out.push({ text: text.slice(at, a), hit: false });
    out.push({ text: text.slice(a, b), hit: true });
    at = b;
  }
  if (at < text.length) out.push({ text: text.slice(at), hit: false });
  return out;
}

const isSpace = (ch: string) => ch === " " || ch === "\n" || ch === "\t";

/** The window of about PASSAGE characters holding the most different query words, then the most matches. */
function passage(src: string, from: Passage["from"], marks: { q: number; r: Range }[]): Passage {
  marks.sort((a, b) => a.r[0] - b.r[0]);
  let best = 0;
  let score = -1;
  for (let i = 0; i < marks.length; i++) {
    const seen = new Set<number>();
    let n = 0;
    for (let j = i; j < marks.length && marks[j].r[1] - marks[i].r[0] <= PASSAGE * 0.7; j++, n++) seen.add(marks[j].q);
    const s = seen.size * 100 + Math.min(n, 20);
    if (s > score) {
      score = s;
      best = i;
    }
  }
  const first = marks.length ? marks[best].r[0] : 0;
  let start = Math.max(0, first - Math.round(PASSAGE * 0.3));
  // open at a sentence when one starts close by
  const stop = Math.max(src.lastIndexOf(". ", first), src.lastIndexOf("? ", first));
  if (stop >= 0 && stop + 2 <= first && first - stop < PASSAGE * 0.45) start = stop + 2;
  // to the word border; a run longer than a line (a path in code) is cut where it stands
  for (let n = 0; n < 60 && start > 0 && !isSpace(src[start - 1]); n++) start--;
  let end = Math.min(src.length, start + PASSAGE);
  for (let n = 0; n < 60 && end < src.length && !isSpace(src[end]); n++) end++;
  const cutEnd = end < src.length;
  while (cutEnd && end > start && " \n\t,;:.-–".includes(src[end - 1]) && !marks.some((m) => m.r[1] === end)) end--;
  const before = src.slice(Math.max(0, start - 3), start).trimEnd();
  return {
    text: src.slice(start, end),
    from,
    ranges: marks.filter((m) => m.r[0] >= start && m.r[1] <= end).map((m): Range => [m.r[0] - start, m.r[1] - start]),
    cutStart: start > 0 && !(before.endsWith(".") || before.endsWith("?") || before.endsWith("!")),
    cutEnd,
  };
}

/** One letter wrong, missing, extra, or two neighbours swapped. */
function oneAway(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const ra = a.slice(i);
  const rb = b.slice(i);
  return (
    ra.slice(1) === rb.slice(1) ||
    ra === rb.slice(1) ||
    ra.slice(1) === rb ||
    (ra.length > 1 && ra[0] === rb[1] && ra[1] === rb[0] && ra.slice(2) === rb.slice(2))
  );
}

export class Engine {
  private docs: Ready[];
  private avg = 1;
  private vocab = new Map<string, number>();
  /** Site words that match a query word, so each query word meets the vocabulary once. */
  private known = new Map<string, [string, number][]>();
  private pending: ({ text: string; body: Field } | undefined)[] = [];
  /** True once every body is indexed (commitText). */
  hasText = false;

  constructor(pieces: Facts[]) {
    this.docs = pieces.map((piece) => ({
      piece,
      title: field(piece.title),
      label: field([...piece.tags, piece.series?.he ?? "", piece.series?.en ?? ""].join(" , ")),
      summary: field(piece.summary),
      text: "",
    }));
    for (const d of this.docs) for (const f of [d.title, d.label, d.summary]) this.count(f);
  }

  get size(): number {
    return this.docs.length;
  }

  private count(f: Field) {
    for (const [w, at] of f.words) this.vocab.set(w, (this.vocab.get(w) ?? 0) + at.length);
  }

  /** Index the bodies of pieces [from, to). Nothing is searched until commitText, so a slice never shows half a site. */
  indexText(text: TextFile["text"], from = 0, to = this.size): void {
    for (let i = from; i < Math.min(to, this.size); i++) {
      const id = pieceId(this.docs[i].piece);
      const src: unknown = Object.hasOwn(text, id) ? text[id] : undefined;
      if (typeof src !== "string") throw new Error(`no text for ${id}`);
      this.pending[i] = { text: src, body: field(src) };
    }
  }

  commitText(): void {
    if (this.hasText) return;
    for (let i = 0; i < this.size; i++) if (!this.pending[i]) throw new Error(`no text for ${pieceId(this.docs[i].piece)}`);
    let n = 0;
    this.docs.forEach((d, i) => {
      const p = this.pending[i]!;
      d.text = p.text;
      d.body = p.body;
      n += p.body.toks.length;
      this.count(p.body);
    });
    this.avg = n / this.size || 1;
    this.pending = [];
    this.known.clear();
    this.hasText = true;
  }

  addText(text: TextFile["text"]): void {
    this.indexText(text);
    this.commitText();
  }

  private forms(q: string): [string, number][] {
    let f = this.known.get(q);
    if (!f) {
      f = [];
      for (const w of this.vocab.keys()) {
        const s = matchToken(q, w);
        if (s > 0) f.push([w, s]);
      }
      if (this.known.size > 200) this.known.clear();
      this.known.set(q, f);
    }
    return f;
  }

  private scan(q: string, f?: Field) {
    let best = 0;
    let sum = 0;
    const at: number[] = [];
    if (f)
      for (const [w, s] of this.forms(q)) {
        const idx = f.words.get(w);
        if (!idx) continue;
        best = Math.max(best, s);
        sum += s * idx.length;
        for (const i of idx) at.push(i);
      }
    return { best, sum, at };
  }

  search(query: string): Found {
    const words = [...new Set(queryTokens(query.slice(0, MAX_QUERY)))];
    // one letter beside other words is noise
    const qs = words.filter((q) => q.length > 1 || words.length === 1).slice(0, MAX_WORDS);
    let hits = this.run(qs, qs.length);
    let relaxed = false;
    if (!hits.length && qs.length > 1) {
      hits = this.run(qs, 1);
      relaxed = hits.length > 0;
    }
    const suggestion = hits.length ? undefined : this.suggest(qs);
    return { hits, relaxed, ...(suggestion ? { suggestion } : {}) };
  }

  private run(qs: string[], need: number): Hit[] {
    const out: Hit[] = [];
    if (!qs.length) return out;
    for (const d of this.docs) {
      let score = 0;
      let matched = 0;
      const titleRanges: Range[] = [];
      const inBody: { q: number; r: Range }[] = [];
      const inSummary: { q: number; r: Range }[] = [];
      const places = new Set<number>();
      const byLabel: string[] = [];
      qs.forEach((q, qi) => {
        const t = this.scan(q, d.title);
        const g = this.scan(q, d.label);
        const x = this.scan(q, d.summary);
        const b = this.scan(q, d.body);
        if (!t.best && !g.best && !x.best && !b.best) return;
        matched++;
        // a word found only in a tag or series: neither the title nor the passage can show it
        if (g.best && !t.best && !x.best && !b.best) byLabel.push(q);
        const long = d.body ? d.body.toks.length / this.avg : 1;
        const tf = b.sum / (b.sum + 3 * (0.3 + 0.7 * long)); // below 1, and lower in a long text
        score += t.best * WEIGHT.title + g.best * WEIGHT.label + x.best * WEIGHT.summary + 3 * tf * WEIGHT.body;
        for (const i of t.at) titleRanges.push([d.title.toks[i].start, d.title.toks[i].end]);
        for (const i of x.at) inSummary.push({ q: qi, r: [d.summary.toks[i].start, d.summary.toks[i].end] });
        for (const i of b.at) {
          places.add(i);
          inBody.push({ q: qi, r: [d.body!.toks[i].start, d.body!.toks[i].end] });
        }
      });
      if (matched < need || !matched) continue;
      const useText = inBody.length > 0 || (!d.piece.summary && d.text !== "");
      out.push({
        piece: d.piece,
        score: score * (matched / qs.length),
        places: places.size,
        titleRanges: titleRanges.sort((a, b) => a[0] - b[0]),
        ...(byLabel.length ? { labels: this.matchedLabels(d.piece, byLabel) } : {}),
        passage: useText ? passage(d.text, "text", inBody) : passage(d.piece.summary, "summary", inSummary),
      });
    }
    return out.sort(
      (a, b) => b.score - a.score || b.piece.created.localeCompare(a.piece.created) || a.piece.slug.localeCompare(b.piece.slug),
    );
  }

  /** Which of the piece's tags and series names hold a query word, with the matches. */
  private matchedLabels(piece: Facts, qs: string[]) {
    const names = new Set([...piece.tags, piece.series?.he ?? "", piece.series?.en ?? ""]);
    return [...names].flatMap((text) => {
      const f = field(text);
      const ranges = qs.flatMap((q) => this.scan(q, f).at.map((i): Range => [f.toks[i].start, f.toks[i].end]));
      return ranges.length ? [{ text, ranges: ranges.sort((a, b) => a[0] - b[0]) }] : [];
    });
  }

  /** For words of four letters or more that match nothing: the most used word one letter away. */
  private suggest(qs: string[]): string | undefined {
    let changed = false;
    const fixed = qs.map((q) => {
      if (q.length < 4 || this.forms(q).length) return q;
      let best = "";
      let n = 0;
      for (const [w, c] of this.vocab) if (c > n && oneAway(q, w)) [best, n] = [w, c];
      if (!best) return q;
      changed = true;
      return this.spell(best);
    });
    return changed ? fixed.join(" ") : undefined;
  }

  /** The word as a text writes it (final letters back), without points. */
  private spell(norm: string): string {
    for (const d of this.docs) {
      for (const [f, src] of [[d.title, d.piece.title], [d.summary, d.piece.summary], [d.body, d.text]] as const) {
        const i = f?.words.get(norm)?.[0];
        if (i !== undefined) return stripMarks(src.slice(f!.toks[i].start, f!.toks[i].end)).normalize("NFC").toLowerCase();
      }
    }
    return norm;
  }
}
