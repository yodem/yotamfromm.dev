// The editor's picker options, taken only from values the items already use (no invented categories or series).
// Pure over a list of items; the server page passes the result to the client form as plain data.
import type { Item, Mode } from "@/lib/schema";

export interface SeriesOption {
  slug: string;
  /** How many items of this mode are in it, and the next free part number. */
  count: number;
  nextOrder: number;
  /** The title of its first part, as a hint. */
  firstTitle: string;
}

export interface EditorOptions {
  categories: string[];
  series: SeriesOption[];
  tags: string[];
  /** Slugs already used in this mode (a new entry may not take one). */
  takenSlugs: string[];
}

const byHe = (a: string, b: string) => a.localeCompare(b, "he");

/**
 * `registryTags` is the mode's list from content/tags.json (null/omitted = no registry, as in a bare fixture): tags are
 * suggested from that list only, never from another mode's items.
 */
export function editorOptions(items: readonly Item[], mode: Mode, registryTags?: readonly string[] | null): EditorOptions {
  const own = items.filter((i) => i.mode === mode);
  const categories = [...new Set(own.map((i) => i.category))].sort(byHe);
  const tags = [...new Set(registryTags ?? own.flatMap((i) => i.tags))].sort(byHe);
  const series = new Map<string, Item[]>();
  for (const i of own) if (i.series) series.set(i.series.slug, [...(series.get(i.series.slug) ?? []), i]);
  return {
    categories,
    tags,
    takenSlugs: own.map((i) => i.slug),
    series: [...series.entries()]
      .map(([slug, parts]) => {
        const sorted = [...parts].sort((a, b) => (a.series?.order ?? 0) - (b.series?.order ?? 0));
        return { slug, count: parts.length, nextOrder: (sorted.at(-1)?.series?.order ?? 0) + 1, firstTitle: sorted[0]?.title ?? "" };
      })
      .sort((a, b) => a.slug.localeCompare(b.slug)),
  };
}
