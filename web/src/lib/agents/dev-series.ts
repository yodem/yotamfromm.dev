// The developer series (r10 F304, R-SS-27), generated from the posts' own front matter (`series: { slug, order }`).
// Nothing here names a series: a slug exists exactly while a published developer post carries it. Server code only.
import { posts } from "@/components/developer/data";
import { createdOf } from "@/lib/created";
import type { Item } from "@/lib/schema";

/** The page of one developer series. */
export const developerSeriesPath = (slug: string): string => `/developer/series/${slug}/`;

/** Published posts only: a draft never counts, even in the local draft preview. */
const published = (): Item[] => posts().filter((i) => i.status === "published");

export interface DeveloperSeries {
  slug: string;
  /** Published posts in series.order (ties by slug). */
  parts: Item[];
}

/** One series' published posts in order; empty when none carries the slug. */
export function developerSeriesParts(slug: string): Item[] {
  return published()
    .filter((i) => i.series?.slug === slug)
    .sort((a, b) => (a.series?.order ?? 0) - (b.series?.order ?? 0) || a.slug.localeCompare(b.slug));
}

/** Every developer series with at least one published post, most recently active first. */
export function developerSeries(): DeveloperSeries[] {
  const slugs = [...new Set(published().flatMap((i) => (i.series ? [i.series.slug] : [])))];
  return slugs
    .map((slug) => ({ slug, parts: developerSeriesParts(slug) }))
    .sort((a, b) => latest(b).localeCompare(latest(a)));
}

const latest = (s: DeveloperSeries): string => s.parts.map(createdOf).sort().at(-1) ?? "";
