// The collection list engine (G23): Hebrew-normalised full-text search, allowlisted filters, sortable columns and
// keyset (cursor) pagination. Pure: rows in, one page out. No offsets anywhere: a page starts strictly after the
// last row of the previous page in the current sort order, so an edit between pages never shifts or repeats rows.
import { createHash } from "node:crypto";
import { matchToken, queryTokens, tokenize } from "@/lib/search/normalize";
import { MODES, TYPES, type ItemType, type Mode } from "@/lib/schema";
import type { Collection } from "./collections";

/** One row of a list view, whatever the collection's store. */
export interface Row {
  /** Stable id: items `<mode>/<slug>`; labels, tags, topics and CV facts their own key. */
  id: string;
  title: string;
  mode?: Mode;
  /** Every mode a row belongs to (a category may span modes); defaults to [mode]. */
  modes?: Mode[];
  type?: ItemType;
  status?: string;
  category?: string;
  series?: string;
  /** YYYY-MM-DD. */
  date?: string;
  cover?: string;
  /** The entry's editor or detail screen. */
  href?: string;
  /** A second line: summary, scope, CV name. */
  meta?: string;
  count?: number;
  priority?: number;
  flags?: string[];
  sample?: boolean;
  /** Search haystack (title, summary, body...). */
  text: string;
}

export const SORT_KEYS = ["date", "title", "status", "type", "mode", "category", "series", "count", "priority"] as const;
export type SortKey = (typeof SORT_KEYS)[number];
export type SortDir = "asc" | "desc";

export interface ListQuery {
  q: string;
  mode?: Mode;
  type?: ItemType;
  status?: string;
  category?: string;
  series?: string;
  /** Inclusive YYYY-MM-DD bounds. */
  from?: string;
  to?: string;
  sort: SortKey;
  dir: SortDir;
  limit: number;
  cursor?: string;
}

export const STATUSES = ["draft", "published", "proposed", "accepted", "in-progress", "drafted", "rejected"] as const;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const LABEL = /^[a-z0-9][a-z0-9-]{0,80}$/;
export const PAGE_SIZES = [25, 50, 100] as const;

/** Which columns, filters and sorts a collection offers. */
export interface ListShape {
  sorts: readonly SortKey[];
  filters: ReadonlyArray<"mode" | "type" | "status" | "category" | "series" | "date">;
  defaultSort: SortKey;
  defaultDir: SortDir;
}

export function listShape(c: Collection): ListShape {
  switch (c.source) {
    case "items":
      return {
        sorts: ["date", "title", "status", "type", "category", "series"],
        filters: [...(c.filter.mode ? [] : (["mode"] as const)), "type", "status", "category", "series", "date"],
        defaultSort: "date",
        defaultDir: "desc",
      };
    case "labels":
      return { sorts: ["title", "mode", "count"], filters: ["mode"], defaultSort: "title", defaultDir: "asc" };
    case "derived":
      return { sorts: ["title", "count"], filters: ["mode"], defaultSort: "count", defaultDir: "desc" };
    case "topics":
      return { sorts: ["priority", "title", "status", "mode", "date"], filters: ["mode", "status", "date"], defaultSort: "priority", defaultDir: "asc" };
    case "cv":
      return { sorts: ["title", "status", "category"], filters: ["status"], defaultSort: "category", defaultDir: "asc" };
  }
}

const one = (v: string | string[] | undefined): string => (Array.isArray(v) ? (v[0] ?? "") : (v ?? "")).trim();

/** Reads the URL's search params into a query. Anything outside the allowlist is dropped, never trusted. */
export function parseListQuery(c: Collection, sp: Record<string, string | string[] | undefined>): ListQuery {
  const shape = listShape(c);
  const has = (f: ListShape["filters"][number]) => shape.filters.includes(f);
  const mode = one(sp.mode);
  const type = one(sp.type);
  const status = one(sp.status);
  const category = one(sp.category);
  const series = one(sp.series);
  const from = one(sp.from);
  const to = one(sp.to);
  const sort = one(sp.sort);
  const dir = one(sp.dir);
  const limit = Number(one(sp.limit));
  const cursor = one(sp.cursor);
  return {
    q: one(sp.q).slice(0, 200),
    mode: has("mode") && (MODES as readonly string[]).includes(mode) ? (mode as Mode) : undefined,
    type: has("type") && (TYPES as readonly string[]).includes(type) ? (type as ItemType) : undefined,
    status: has("status") && (STATUSES as readonly string[]).includes(status) ? status : undefined,
    category: has("category") && LABEL.test(category) ? category : undefined,
    series: has("series") && (LABEL.test(series) || series === "none") ? series : undefined,
    from: has("date") && DAY.test(from) ? from : undefined,
    to: has("date") && DAY.test(to) ? to : undefined,
    sort: (shape.sorts as readonly string[]).includes(sort) ? (sort as SortKey) : shape.defaultSort,
    dir: dir === "asc" || dir === "desc" ? dir : shape.defaultDir,
    limit: (PAGE_SIZES as readonly number[]).includes(limit) ? limit : PAGE_SIZES[0],
    cursor: /^[A-Za-z0-9_-]{1,600}$/.test(cursor) ? cursor : undefined,
  };
}

/** The query as URL params (allowlisted keys only, defaults left out), for links, saved filters and redirects. */
export function queryParams(c: Collection, q: ListQuery, over: Partial<ListQuery> = {}): URLSearchParams {
  const shape = listShape(c);
  const m = { ...q, ...over };
  const p = new URLSearchParams();
  if (m.q) p.set("q", m.q);
  for (const k of ["mode", "type", "status", "category", "series", "from", "to"] as const) if (m[k]) p.set(k, String(m[k]));
  if (m.sort !== shape.defaultSort) p.set("sort", m.sort);
  if (m.dir !== shape.defaultDir) p.set("dir", m.dir);
  if (m.limit !== PAGE_SIZES[0]) p.set("limit", String(m.limit));
  if (m.cursor) p.set("cursor", m.cursor);
  return p;
}

// ---- search ----

/** Rows that match every query word (the site search's Hebrew matching: niqqud, finals, prefixes), best first. */
export function searchRows(rows: readonly Row[], q: string): Map<string, number> {
  const words = queryTokens(q);
  const out = new Map<string, number>();
  for (const r of rows) {
    if (words.length === 0) {
      out.set(r.id, 0);
      continue;
    }
    const doc = [...new Set(tokenize(`${r.title} ${r.id} ${r.text}`).map((t) => t.norm))];
    let score = 0;
    let all = true;
    for (const w of words) {
      let best = 0;
      for (const d of doc) best = Math.max(best, matchToken(w, d));
      if (best === 0) {
        all = false;
        break;
      }
      score += best;
    }
    if (all) out.set(r.id, score);
  }
  return out;
}

// ---- filters ----

export function filterRows(rows: readonly Row[], q: ListQuery): Row[] {
  return rows.filter(
    (r) =>
      (!q.mode || (r.modes ?? (r.mode ? [r.mode] : [])).includes(q.mode)) &&
      (!q.type || r.type === q.type) &&
      (!q.status || r.status === q.status) &&
      (!q.category || r.category === q.category) &&
      (!q.series || (q.series === "none" ? !r.series : r.series === q.series)) &&
      (!q.from || (r.date !== undefined && r.date >= q.from)) &&
      (!q.to || (r.date !== undefined && r.date <= q.to)),
  );
}

// ---- sort and cursor ----

const collator = new Intl.Collator("he", { numeric: true, sensitivity: "base" });

/** The sort value of a row, as a string or number. Missing values sort last in either direction. */
function sortValue(r: Row, k: SortKey): string | number | null {
  switch (k) {
    case "title":
      return r.title;
    case "count":
      return r.count ?? null;
    case "priority":
      return r.priority ?? null;
    default:
      return r[k] ?? null;
  }
}

type Val = string | number | null;

function compareVal(a: Val, b: Val, dir: SortDir): number {
  if (a === b) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  const c = typeof a === "number" && typeof b === "number" ? a - b : collator.compare(String(a), String(b)) || (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0);
  return dir === "asc" ? c : -c;
}

/** Total order: the column, then the id (unique), so the cursor never ties. */
function compareKey(av: Val, aid: string, bv: Val, bid: string, dir: SortDir): number {
  return compareVal(av, bv, dir) || (aid < bid ? -1 : aid > bid ? 1 : 0);
}

export function sortRows(rows: readonly Row[], sort: SortKey, dir: SortDir): Row[] {
  return [...rows].sort((a, b) => compareKey(sortValue(a, sort), a.id, sortValue(b, sort), b.id, dir));
}

interface CursorBody {
  /** sort key + dir + filter hash: a cursor from another view is refused. */
  h: string;
  v: Val;
  id: string;
}

/** A short hash of everything that defines the ordered set: the collection, filters, search and sort. */
export function viewHash(c: Collection, q: ListQuery): string {
  const p = queryParams(c, q, { cursor: undefined, limit: PAGE_SIZES[0] });
  return createHash("sha256").update(`${c.key}?${p.toString()}|${q.sort}|${q.dir}`).digest("base64url").slice(0, 16);
}

export function encodeCursor(c: Collection, q: ListQuery, last: Row): string {
  const body: CursorBody = { h: viewHash(c, q), v: sortValue(last, q.sort), id: last.id };
  return Buffer.from(JSON.stringify(body), "utf8").toString("base64url");
}

/** The cursor's position, or null when it is malformed or belongs to another view (the list starts over). */
export function decodeCursor(c: Collection, q: ListQuery, cursor: string | undefined): { v: Val; id: string } | null {
  if (!cursor) return null;
  try {
    const body = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")) as CursorBody;
    if (body.h !== viewHash(c, q) || typeof body.id !== "string") return null;
    if (body.v !== null && typeof body.v !== "string" && typeof body.v !== "number") return null;
    return { v: body.v, id: body.id };
  } catch {
    return null;
  }
}

export interface ListPage {
  rows: Row[];
  /** Matching rows in all pages. */
  total: number;
  /** The cursor for the next page, when there is one. */
  next?: string;
  /** True when this page is not the first (a "back to the first page" link). */
  continued: boolean;
  /** The cursor was refused (another view, or tampered): the page shown is the first. */
  cursorReset: boolean;
}

/** One page of a collection list: search → filters → sort → rows strictly after the cursor. */
export function listPage(c: Collection, all: readonly Row[], q: ListQuery): ListPage {
  const hits = searchRows(all, q.q);
  const matched = filterRows(all.filter((r) => hits.has(r.id)), q);
  const sorted = sortRows(matched, q.sort, q.dir);
  const at = decodeCursor(c, q, q.cursor);
  const after = at ? sorted.filter((r) => compareKey(sortValue(r, q.sort), r.id, at.v, at.id, q.dir) > 0) : sorted;
  const rows = after.slice(0, q.limit);
  const more = after.length > rows.length;
  return {
    rows,
    total: sorted.length,
    next: more && rows.length ? encodeCursor(c, q, rows[rows.length - 1]) : undefined,
    continued: Boolean(at),
    cursorReset: Boolean(q.cursor) && !at,
  };
}
