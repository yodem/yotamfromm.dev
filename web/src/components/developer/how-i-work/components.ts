// The components of "How I work" (r10 H8): one JSON file each under content/how-i-work/components/, written from his
// own Trove pages (the Way of Work book). The index cards, the component pages and the next-component links are all
// generated from these files; nothing is listed in a component. A file that does not parse is dropped, never rendered.
import fs from "node:fs";
import path from "node:path";
import { contentDir } from "@/lib/content";
import { loadHowIWork } from "../howIWork";

/** The epigraph of the How I work index (English only section, so the strings live here, not in the catalogues). */
export const HOW_EPIGRAPH = {
  quoteHe: "אל תאמין בעצמך עד יום מותך",
  quoteEn: "Do not trust yourself until the day you die",
  source: "Mishnah, Avot 2:4",
  line: "So I try every tool before I keep it, and I keep checking that it gives more than it takes.",
};

export interface HowPractice {
  id: string;
  title: string;
  why: string;
  examples: string[];
}
export interface HowSourcePage {
  page: number;
  title: string;
}
export interface HowSource {
  book: string;
  bookTitle: string;
  pages: HowSourcePage[];
}
export interface HowComponent {
  slug: string;
  order: number;
  /** "practices": the page lists the practices. "tools": the page lists the generated skills and plugins. */
  kind: "practices" | "tools";
  title: string;
  summary: string;
  practices: HowPractice[];
  source: HowSource | null;
  /** The Markdown body of the page (content/how-i-work/<slug>.md), when there is one. */
  body: string | null;
}

const isStr = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";
const rec = (v: unknown): Record<string, unknown> | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function parseComponent(raw: unknown, body: string | null = null): HowComponent | null {
  const r = rec(raw);
  if (!r || !isStr(r.slug) || !SLUG.test(r.slug) || !isStr(r.title) || !isStr(r.summary) || typeof r.order !== "number") return null;
  const kind = r.kind === "tools" ? "tools" : "practices";
  const practices: HowPractice[] = [];
  for (const p of Array.isArray(r.practices) ? r.practices : []) {
    const pp = rec(p);
    if (!pp || !isStr(pp.id) || !isStr(pp.title) || !isStr(pp.why)) continue;
    practices.push({ id: pp.id, title: pp.title, why: pp.why, examples: (Array.isArray(pp.examples) ? pp.examples : []).filter(isStr) });
  }
  let source: HowSource | null = null;
  const s = rec(r.source);
  if (s && isStr(s.book) && isStr(s.bookTitle)) {
    const pages = (Array.isArray(s.pages) ? s.pages : []).flatMap((x) => {
      const xx = rec(x);
      return xx && typeof xx.page === "number" && isStr(xx.title) ? [{ page: xx.page, title: xx.title }] : [];
    });
    if (pages.length) source = { book: s.book, bookTitle: s.bookTitle, pages };
  }
  const text = body && body.trim() ? body : null;
  if (kind === "practices" && !practices.length && !text) return null; // a component with nothing to say is not a page
  return { slug: r.slug, order: r.order, kind, title: r.title, summary: r.summary, practices, source, body: text };
}

/** The optional body of a component: content/how-i-work/<slug>.md. A missing or unreadable file is no body. */
function readBody(dir: string, slug: string): string | null {
  if (!SLUG.test(slug)) return null;
  try {
    return fs.readFileSync(path.join(dir, "how-i-work", `${slug}.md`), "utf8");
  } catch {
    return null;
  }
}

export function loadHowComponents(dir: string = contentDir()): HowComponent[] {
  const folder = path.join(dir, "how-i-work", "components");
  let names: string[] = [];
  try {
    names = fs.readdirSync(folder).filter((n) => n.endsWith(".json"));
  } catch {
    return [];
  }
  const out: HowComponent[] = [];
  const seen = new Set<string>();
  for (const n of names) {
    try {
      const raw = JSON.parse(fs.readFileSync(path.join(folder, n), "utf8"));
      const c = parseComponent(raw, readBody(dir, rec(raw) && isStr(rec(raw)!.slug) ? (rec(raw)!.slug as string) : ""));
      if (c && !seen.has(c.slug)) {
        seen.add(c.slug);
        out.push(c);
      }
    } catch {
      /* a broken file is dropped */
    }
  }
  // The tools component is generated: with no listed tool there is nothing to open.
  const tools = loadHowIWork(dir).groups.reduce((n, g) => n + g.items.length, 0);
  return out.filter((c) => c.kind !== "tools" || tools > 0).sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
}

/** The number a card shows: practices, or (for the tools component) generated tools. */
export function componentCount(c: HowComponent, dir: string = contentDir()): number {
  return c.kind === "tools" ? loadHowIWork(dir).groups.reduce((n, g) => n + g.items.length, 0) : c.practices.length;
}

export function nextComponent(all: HowComponent[], slug: string): HowComponent | null {
  const i = all.findIndex((c) => c.slug === slug);
  return i >= 0 && i < all.length - 1 ? all[i + 1] : null;
}
