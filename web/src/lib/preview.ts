// Local draft preview (PREVIEW_DRAFTS=1). Yotam sees his imported drafts on the real pages, marked
// "טיוטה — לא פורסם", without publishing anything. It only ever turns on when the flag is set AND the build is not
// on Vercel (VERCEL is set on every Vercel build and function), so a stray env var can never put a draft online.
//
// Only the page lists and item pages (lib/content.ts, the home doors) and the local /search page read drafts through
// it. getPublished() stays strictly published-only, and every public output (RSS, sitemap, search.json, the weekly
// digest) reads getPublished(), with or without the flag.
import { getItems, type ItemQuery } from "./items";
import type { Item } from "./schema";

export function previewDrafts(env: Record<string, string | undefined> = process.env): boolean {
  return env.PREVIEW_DRAFTS === "1" && !env.VERCEL;
}

/** Items for the public pages: published only, plus drafts in local preview. */
export const pageItems = (q: Omit<ItemQuery, "includeDrafts"> = {}): Item[] => getItems({ ...q, includeDrafts: previewDrafts() }).filter((i) => !i.hidden);

export const isDraft = (i: Pick<Item, "status">): boolean => i.status === "draft";
