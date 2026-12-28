import { seriesItems } from "@/lib/content";
import type { Item } from "@/lib/schema";

/** The published parts of an item's series and its place among them (1-based), or null outside a series. */
export function placeInSeries(item: Item): { parts: Item[]; n: number; m: number } | null {
  if (!item.series) return null;
  const parts = seriesItems(item.mode, item.series.slug);
  const idx = parts.findIndex((p) => p.slug === item.slug);
  if (idx < 0) return null;
  return { parts, n: idx + 1, m: parts.length };
}
