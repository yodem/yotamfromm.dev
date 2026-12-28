// The build-time content graph (G5): items, tags, series, body links and backlinks, computed once per build from the
// content files. Nothing here touches a database or a store; Neon keeps runtime data only. The result is memoized per
// content folder and preview mode, so every page that asks for a relation reads the same in-memory graph.
import { contentDir } from "./content";
import { pageItems, previewDrafts } from "./preview";
import { itemPath } from "./routes";
import type { Item, Mode } from "./schema";

export interface ContentGraph {
  /** Items in the order pageItems() lists them (newest first), per mode. */
  byMode: Record<Mode, Item[]>;
  /** "mode/slug" -> item. */
  items: Map<string, Item>;
  /** Tag -> items that carry it (any mode). */
  tags: Map<string, Item[]>;
  /** "mode/series" -> items of that series. */
  series: Map<string, Item[]>;
  /** "mode/slug" -> the item keys its body links to (item pages only, no self links). */
  links: Map<string, string[]>;
  /** "mode/slug" -> items whose body links to it, newest first. */
  backlinks: Map<string, Item[]>;
}

export const keyOf = (i: Pick<Item, "mode" | "slug">): string => `${i.mode}/${i.slug}`;

// [text](/path/) and [text](/path/#anchor): in-site links only; fenced code is not a link.
const LINK = /\]\((\/[^)\s#?]*)(?:[#?][^)\s]*)?\)/g;

function bodyTargets(body: string, byPath: Map<string, Item>): string[] {
  const prose = body.replace(/^(```|~~~)[\s\S]*?^\1/gm, "");
  const out = new Set<string>();
  for (const m of prose.matchAll(LINK)) {
    const p = m[1].endsWith("/") ? m[1] : `${m[1]}/`;
    const hit = byPath.get(p);
    if (hit) out.add(keyOf(hit));
  }
  return [...out];
}

function build(): ContentGraph {
  const all = pageItems();
  const byMode = { developer: [], together: [], philosopher: [] } as Record<Mode, Item[]>;
  const items = new Map<string, Item>();
  const tags = new Map<string, Item[]>();
  const series = new Map<string, Item[]>();
  const push = (m: Map<string, Item[]>, k: string, i: Item) => m.set(k, [...(m.get(k) ?? []), i]);
  for (const i of all) {
    byMode[i.mode].push(i);
    items.set(keyOf(i), i);
    for (const t of i.tags) push(tags, t, i);
    if (i.series) push(series, `${i.mode}/${i.series.slug}`, i);
  }
  const byPath = new Map(all.map((i) => [itemPath(i), i] as const));
  const links = new Map<string, string[]>();
  const backlinks = new Map<string, Item[]>();
  for (const i of all) {
    const to = bodyTargets(i.body, byPath).filter((k) => k !== keyOf(i));
    links.set(keyOf(i), to);
    for (const k of to) push(backlinks, k, i);
  }
  return { byMode, items, tags, series, links, backlinks };
}

let memo: { key: string; graph: ContentGraph } | undefined;

/** The graph for the current content folder, built on first use and reused after. */
export function getGraph(): ContentGraph {
  const key = `${contentDir()}|${previewDrafts() ? "preview" : "published"}`;
  if (!memo || memo.key !== key) memo = { key, graph: build() };
  return memo.graph;
}

/** Items whose body links to this item, newest first. */
export const backlinksOf = (item: Pick<Item, "mode" | "slug">): Item[] => getGraph().backlinks.get(keyOf(item)) ?? [];
