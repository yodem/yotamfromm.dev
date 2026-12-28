// Build-time content helpers for the public pages. They read pageItems() (lib/preview.ts): published items only,
// plus drafts ONLY in the local draft preview (PREVIEW_DRAFTS=1, never on Vercel). Feeds, the sitemap
// (lib/routes.ts), search.json and the digest never come through here: they read pageItems() directly. Files are read synchronously on
// purpose: this runs only while Next prerenders or tests run.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { getGraph } from "./graph";
import { pageItems } from "./preview";
import type { Item, Mode } from "./schema";

export function contentDir(): string {
  // an empty variable counts as unset (the e2e bare server blanks every env var it does not use)
  return process.env.CONTENT_DIR || path.join(process.cwd(), "content");
}

export type Lang = "he" | "en";
export type Status = "draft" | "published";

// ---- lists for the pages (published only; drafts too in local preview) ----

const isWriting = (i: Item) => i.type !== "project";

/** Developer projects, for /developer and the project pages. */
export const developerProjects = (): Item[] => pageItems({ mode: "developer", type: "project" });

/** Developer writing (everything but projects), for /developer/blog. */
export const developerWriting = (): Item[] => pageItems({ mode: "developer" }).filter(isWriting);

/** A mode's posts and articles (no projects), newest first. */
export const modeReading = (mode: Mode): Item[] => pageItems({ mode }).filter(isWriting);

/** Together posts (and any together article or study): /together/posts/<slug>. */
export const togetherPosts = (): Item[] => modeReading("together");

/** Philosopher posts and study notes (not articles): /philosopher/posts/<slug>. */
export const philosopherPosts = (): Item[] => modeReading("philosopher").filter((i) => i.type !== "article");

/** Philosopher articles, for /philosopher/articles. */
export const philosopherArticles = (): Item[] => pageItems({ mode: "philosopher", type: "article" });

/** Items of one series in a mode, in series order. */
export function seriesItems(mode: Mode, slug: string): Item[] {
  return pageItems({ mode })
    .filter((i) => i.series?.slug === slug)
    .sort((a, b) => (a.series?.order ?? 0) - (b.series?.order ?? 0) || a.slug.localeCompare(b.slug));
}

/** Every series slug in a mode, most recently active first. */
export const seriesOf = (mode: Mode): string[] =>
  [...new Set(pageItems({ mode }).flatMap((i) => (i.series ? [i.series.slug] : [])))];

/** Every category slug in a mode, most recently used first. */
export const categoriesOf = (mode: Mode): string[] => [...new Set(pageItems({ mode }).map((i) => i.category))];

export const categoryItems = (mode: Mode, slug: string): Item[] => pageItems({ mode }).filter((i) => i.category === slug);

/** Every tag on a published item, any mode. */
export const allTags = (): string[] => [...new Set(pageItems().flatMap((i) => i.tags))].sort();

export const tagItems = (tag: string): Item[] => pageItems().filter((i) => i.tags.includes(tag));

/** Every tag on an item of one mode. */
export const tagsOf = (mode: Mode): string[] => [...new Set(pageItems({ mode }).flatMap((i) => i.tags))].sort();

/** The items of one mode that carry a tag, in the order the mode lists them. */
export const modeTagItems = (mode: Mode, tag: string): Item[] => pageItems({ mode }).filter((i) => i.tags.includes(tag));

/** The newest published piece of a mode (a door's live hook): writing first, else anything. */
export const newest = (mode: Mode): Item | undefined => modeReading(mode)[0] ?? pageItems({ mode })[0];

/** "Next to read": same series first, then same category, then the newest others; never the item itself. */
export function nextToRead(item: Item, n = 3): Item[] {
  const pool = getGraph().byMode[item.mode].filter((i) => i.slug !== item.slug && isWriting(i));
  const score = (i: Item) => (item.series && i.series?.slug === item.series.slug ? 2 : 0) + (i.category === item.category ? 1 : 0);
  return pool
    .map((i, idx) => ({ i, idx, s: score(i) }))
    .sort((a, b) => b.s - a.s || a.idx - b.idx)
    .slice(0, n)
    .map((x) => x.i);
}

// ---- static pages (about, privacy): Hebrew markdown in content/pages/<slug>.he.md ----

export interface Page {
  slug: string;
  lang: Lang;
  title: string;
  summary: string;
  body: string;
  updatedAt: string;
}

const str = (v: unknown, d = ""): string => (v instanceof Date ? v.toISOString().slice(0, 10) : v == null ? d : String(v));

export function getPage(slug: "about" | "privacy"): Page {
  const file = path.join(contentDir(), "pages", `${slug}.he.md`);
  const { data, content } = matter(fs.readFileSync(file, "utf8"));
  return { slug, lang: "he", title: str(data.title, slug), summary: str(data.summary), body: content.trim(), updatedAt: str(data.updatedAt) };
}
