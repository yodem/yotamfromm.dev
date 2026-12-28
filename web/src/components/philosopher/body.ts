// Pure helpers that shape a rendered body for the Read layout. The input is lib/markdown.ts output (raw HTML in the
// source is already dropped there), so the shapes below are the only ones remark-rehype emits.
import { WORDS_PER_MINUTE } from "@/lib/paths";

export interface Heading {
  id: string;
  text: string;
}

/** One chapter: a top-level section of the body, its subsections, and its own reading time. */
export interface Chapter extends Heading {
  minutes: number;
  children: Heading[];
}

export interface ReadBody {
  /** The body without its footnotes section. Headings are re-levelled so the body's top level is h2 (the page's h1 is
   * the title); chapters carry ids "part-n", their subsections "part-n-m". */
  html: string;
  /** The chapters, in order, for the chapter contents. */
  chapters: Chapter[];
  /** The chapters as plain headings (id and text). */
  headings: Heading[];
  /** remark-gfm's footnotes section (heading and list), for the glosses margin; null when there are none. */
  notes: string | null;
}

const stripTags = (s: string) =>
  s
    .replace(/<sup>[\s\S]*?<\/sup>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;|\s+/g, " ")
    .trim();
const same = (a: string) => a.replace(/["'״׳“”*:.,\s]+/g, "");
const wordCount = (html: string) => stripTags(html).split(/\s+/).filter(Boolean).length;
const minutesOf = (html: string) => Math.max(1, Math.round(wordCount(html) / WORDS_PER_MINUTE));

/**
 * Splits off the footnotes and turns the body's own headings into chapters (P4): the shallowest heading level in the
 * body is the chapter level, re-levelled to h2; the level under it becomes h3 subsections; deeper levels keep their
 * distance. A leading heading that repeats `title` is dropped (the page already shows it) and empty headings vanish.
 */
export function shapeBody(rendered: string, title = ""): ReadBody {
  const notesMatch = rendered.match(/<section data-footnotes[^>]*>[\s\S]*?<\/section>\s*$/);
  const notes = notesMatch ? notesMatch[0].trim() : null;
  let html = notesMatch ? rendered.slice(0, notesMatch.index).trimEnd() : rendered;

  const HEADING = /<h([1-6])>([\s\S]*?)<\/h\1>/g;
  // empty headings, then a leading heading that repeats the title
  html = html.replace(HEADING, (m, _l, inner: string) => (stripTags(inner) ? m : ""));
  const first = /^\s*<h[1-6]>([\s\S]*?)<\/h[1-6]>\s*/.exec(html);
  if (first && title && same(stripTags(first[1])) === same(title)) html = html.slice(first[0].length);

  const levels = [...html.matchAll(HEADING)].map((m) => Number(m[1]));
  if (!levels.length) return { html, chapters: [], headings: [], notes };
  const top = Math.min(...levels);

  const chapters: Chapter[] = [];
  html = html.replace(HEADING, (_m, l: string, inner: string) => {
    const level = Math.min(6, Number(l) - top + 2);
    let id = "";
    if (level === 2) {
      id = `part-${chapters.length + 1}`;
      chapters.push({ id, text: stripTags(inner), minutes: 1, children: [] });
    } else if (level === 3 && chapters.length) {
      const ch = chapters[chapters.length - 1];
      id = `${ch.id}-${ch.children.length + 1}`;
      ch.children.push({ id, text: stripTags(inner) });
    }
    return id ? `<h${level} id="${id}">${inner}</h${level}>` : `<h${level}>${inner}</h${level}>`;
  });
  // each chapter's own reading time: its words up to the next chapter heading
  const parts = html.split(/<h2 id="part-\d+">/).slice(1);
  parts.forEach((part, i) => {
    if (chapters[i]) chapters[i].minutes = minutesOf(part);
  });
  return { html, chapters, headings: chapters.map(({ id, text }) => ({ id, text })), notes };
}

/** The opening lines of a markdown body as plain text: the first prose paragraph, cut at a word near `max`. */
export function openingLines(markdown: string, max = 240): string {
  const para = markdown
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .find((p) => p && !/^(#|>|[-*+] |\d+\. |\[\^|\||```)/.test(p));
  if (!para) return "";
  const text = para
    .replace(/\[\^[^\]]+\]/g, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max * 0.6)).trimEnd()}…`;
}
