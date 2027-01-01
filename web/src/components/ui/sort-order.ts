// The orders a reader can pick above a long index (SortedList.tsx). Pure: no DOM, no React.
// The list arrives newest first, in the site's creation order (lib/created.ts), and every order starts from that.

export type Sort = "newest" | "oldest" | "read";

/** "Most read" is offered only when at least this many items of the list have a view. */
export const READ_FLOOR = 3;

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

/** Whether the counts (one per item, in list order) are worth ordering by. */
export const canSortByRead = (views: readonly number[] | null | undefined): boolean =>
  (views?.filter((n) => n > 0).length ?? 0) >= READ_FLOOR;

/** The positions of the newest-first list in the chosen order. Oldest is its exact reverse; in most read, ties stay newest first. */
export function orderOf(length: number, sort: Sort, views?: readonly number[] | null): number[] {
  const newest = Array.from({ length }, (_, i) => i);
  if (sort === "oldest") return newest.reverse();
  if (sort === "read" && views) return newest.sort((a, b) => (views[b] ?? 0) - (views[a] ?? 0) || a - b);
  return newest;
}
