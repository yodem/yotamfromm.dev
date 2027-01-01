// The orders a reader can pick above a long index (SortedList.tsx). Pure: no DOM, no React.
// The list arrives newest first, in the site's creation order (lib/created.ts), and every order starts from that.

export type Sort = "newest" | "oldest" | "read";

const PARAM = "sort";

/** The order a query string asks for; anything else means newest. */
export function parseSort(search: string): Sort {
  const value = new URLSearchParams(search).get(PARAM);
  return value === "oldest" || value === "read" ? value : "newest";
}

/** `href` with the order written into it: no parameter for newest, other parameters and the hash kept. */
export function withSort(href: string, sort: Sort): string {
  const url = new URL(href);
  if (sort === "newest") url.searchParams.delete(PARAM);
  else url.searchParams.set(PARAM, sort);
  return url.href;
}

/** The counts to order by: one that did not load counts as 0. Null when none loaded. */
export const loadedViews = (all: readonly (number | null)[] | null): number[] | null =>
  all?.some((n) => n !== null) ? all.map((n) => n ?? 0) : null;

/** "Most read" is offered once the counts (one per item, in list order) are loaded and one item has a view. */
export const canSortByRead = (views: readonly number[] | null | undefined): boolean => views?.some((n) => n > 0) ?? false;

/** The positions of the newest-first list in the chosen order. Oldest is its exact reverse; in most read, ties stay newest first. */
export function orderOf(length: number, sort: Sort, views?: readonly number[] | null): number[] {
  const newest = Array.from({ length }, (_, i) => i);
  if (sort === "oldest") return newest.reverse();
  if (sort === "read" && views) return newest.sort((a, b) => (views[b] ?? 0) - (views[a] ?? 0) || a - b);
  return newest;
}
