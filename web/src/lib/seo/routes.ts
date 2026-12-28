// Route -> content lookups for the sitemap and metadata (r7 O5). Published items only, via getPublished().
import { getPublished } from "@/lib/items";
import { categoryPath, itemPath, modeTagPath, seriesPath, tagPath } from "@/lib/routes";
import type { Item } from "@/lib/schema";

/** The item that owns a canonical item URL, or undefined for any other path. */
export function itemAt(path: string): Item | undefined {
  return getPublished().find((i) => itemPath(i) === path);
}

/** An item's honest last-modified date: its updatedAt, else its publishedAt (YYYY-MM-DD). */
export const itemModified = (i: Pick<Item, "updatedAt" | "publishedAt">): string => i.updatedAt ?? i.publishedAt;

/** Path -> newest member date for list-like pages built from items (series, category, tag). Other pages are absent. */
export function listModified(): Map<string, string> {
  const m = new Map<string, string>();
  const bump = (p: string | undefined, d: string) => {
    if (p && (!m.has(p) || d > m.get(p)!)) m.set(p, d);
  };
  for (const i of getPublished()) {
    const d = itemModified(i);
    bump(i.series ? seriesPath(i.mode, i.series.slug) : undefined, d);
    bump(categoryPath(i.mode, i.category), d);
    for (const t of i.tags) {
      bump(tagPath(t), d);
      bump(modeTagPath(i.mode, t), d);
    }
  }
  return m;
}

/** Posts are BlogPosting, philosopher articles are Article. */
export const articleTypeOf = (i: Pick<Item, "mode" | "type">): "Article" | "BlogPosting" => (i.mode === "philosopher" && i.type === "article" ? "Article" : "BlogPosting");
