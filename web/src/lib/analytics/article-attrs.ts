// The page context a post's <article> carries for GA4 events (read at send time by lib/analytics/ga-events.ts).
// One helper for every renderer, so all posts describe themselves the same way. A draft sends nothing.
import type { Item } from "@/lib/schema";

export type GaArticleAttrs = {
  "data-ga-mode": string;
  "data-ga-type": string;
  "data-ga-series"?: string;
  "data-ga-lang": string;
  "data-ga-skip"?: "";
};

export function gaArticleAttrs(item: Pick<Item, "mode" | "type" | "lang" | "status"> & { series?: { slug: string } | null }): GaArticleAttrs {
  return {
    "data-ga-mode": item.mode,
    "data-ga-type": item.type,
    ...(item.series ? { "data-ga-series": item.series.slug } : {}),
    "data-ga-lang": item.lang,
    ...(item.status === "draft" ? { "data-ga-skip": "" as const } : {}),
  };
}
