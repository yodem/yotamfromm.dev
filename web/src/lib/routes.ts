// The public route map: item URLs, label URLs and the full list of public pages (sitemap.ts and, through
// /sitemap.xml, scripts/export-public.mjs read it). Every dynamic route comes from getPublished(), so a draft
// never gets a URL here.
import { loadHowComponents } from "../components/developer/how-i-work/components";
import { developerSeries } from "./agents/dev-series";
import { getPublished } from "./items";
import type { Item } from "./schema";
import { NAV_DATA } from "./nav-data";

/** Pages that exist whatever the content. Paths end with a slash (trailingSlash: true). */
export const STATIC_ROUTES: readonly string[] = NAV_DATA.staticRoutes;

/** The page of one item. */
export function itemPath(i: Pick<Item, "mode" | "type" | "slug">): string {
  if (i.mode === "developer") return i.type === "project" ? `/developer/projects/${i.slug}/` : `/developer/blog/${i.slug}/`;
  if (i.mode === "together") return `/together/posts/${i.slug}/`;
  return i.type === "article" ? `/philosopher/articles/${i.slug}/` : `/philosopher/posts/${i.slug}/`;
}

/** The cross-mode tag page. Tags are free text (often Hebrew), so the segment is percent-encoded. */
export const tagPath = (tag: string): string => `/tags/${encodeURIComponent(tag)}/`;

/** A tag inside one mode: /developer/tags/<tag>/. The page lists only that mode's items, in that mode's look. */
export const modeTagPath = (mode: Item["mode"], tag: string): string => `/${mode}/tags/${encodeURIComponent(tag)}/`;

/** Series pages exist in every mode (a developer series since r10: /developer/series/<slug>/). */
export function seriesPath(mode: Item["mode"], slug: string): string | undefined {
  return `/${mode}/series/${slug}/`;
}

/** One page of "How I work" per component file (content/how-i-work/components/). */
export const howComponentPath = (slug: string): string => `/developer/how-i-work/${slug}/`;

/** Category pages exist in philosopher only. */
export function categoryPath(mode: Item["mode"], slug: string): string | undefined {
  return mode === "philosopher" ? `/philosopher/category/${slug}/` : undefined;
}

/** The modes whose published items carry a tag, in site order. */
export const modesOfTag = (items: readonly Pick<Item, "mode" | "tags">[], tag: string): Item["mode"][] =>
  (["developer", "together", "philosopher"] as const).filter((m) => items.some((i) => i.mode === m && i.tags.includes(tag)));

/**
 * Every public path, derived from getPublished() only (never the page helpers in content.ts, which include drafts in
 * the local preview). No /admin, /api or feeds.
 */
export function publicRoutes(): string[] {
  const published = getPublished();
  const uniq = (xs: string[]) => [...new Set(xs)];
  const routes = [
    ...STATIC_ROUTES,
    ...published.map(itemPath),
    ...developerSeries().map((s) => seriesPath("developer", s.slug)!),
    ...loadHowComponents().map((c) => howComponentPath(c.slug)),
    ...(["together", "philosopher"] as const).flatMap((m) =>
      uniq(published.filter((i) => i.mode === m).flatMap((i) => (i.series ? [i.series.slug] : []))).map((s) => seriesPath(m, s)!),
    ),
    ...uniq(published.filter((i) => i.mode === "philosopher").map((i) => i.category)).map((c) => categoryPath("philosopher", c)!),
    // A tag has a page in every mode that carries it; the cross-mode page is canonical only where it adds something
    // (the tag sits in two or more modes). A single-mode tag's /tags/<tag>/ still renders but points at the mode page.
    ...(["developer", "together", "philosopher"] as const).flatMap((m) =>
      uniq(published.filter((i) => i.mode === m).flatMap((i) => i.tags)).sort().map((t) => modeTagPath(m, t)),
    ),
    ...uniq(published.flatMap((i) => i.tags)).sort().filter((t) => modesOfTag(published, t).length > 1).map(tagPath),
  ];
  return [...new Set(routes)];
}
