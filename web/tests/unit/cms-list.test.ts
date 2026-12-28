// G23: the collection list engine. Hebrew-normalised search, allowlisted filters, sortable columns and keyset
// cursors (no offsets): walking the pages with any sort visits every row exactly once.
import { describe, expect, it } from "vitest";
import { getCollection } from "@/lib/cms/collections";
import { listPage, parseListQuery, queryParams, type Row } from "@/lib/cms/list";

const posts = getCollection("philosopher-posts")!;
const cv = getCollection("cv")!;

const row = (n: number, extra: Partial<Row> = {}): Row => ({
  id: `philosopher/p-${String(n).padStart(2, "0")}`,
  title: `פוסט ${n}`,
  mode: "philosopher",
  type: n % 3 === 0 ? "study" : "post",
  status: n % 2 ? "draft" : "published",
  category: n % 4 ? "kabbalah" : "bible-and-interpretation",
  series: n % 5 === 0 ? "jewish-philosophy" : undefined,
  // Many equal dates on purpose: the id breaks the ties, so the cursor never skips or repeats.
  date: `2026-0${(n % 3) + 1}-01`,
  text: "",
  ...extra,
});
const ROWS = Array.from({ length: 57 }, (_, i) => row(i + 1));

function walk(sp: Record<string, string>): string[] {
  const seen: string[] = [];
  let cursor: string | undefined;
  for (let guard = 0; guard < 100; guard++) {
    const q = parseListQuery(posts, { ...sp, ...(cursor ? { cursor } : {}) });
    const page = listPage(posts, ROWS, q);
    expect(page.cursorReset).toBe(false);
    seen.push(...page.rows.map((r) => r.id));
    if (!page.next) return seen;
    cursor = page.next;
  }
  throw new Error("pagination did not end");
}

describe("cursor pagination", () => {
  it.each([
    [{}],
    [{ sort: "title", dir: "asc" }],
    [{ sort: "date", dir: "asc" }],
    [{ sort: "status" }],
    [{ sort: "series", dir: "desc" }],
    [{ sort: "category", limit: "50" }],
  ])("visits every row exactly once (%j)", (sp) => {
    const ids = walk(sp as Record<string, string>);
    expect(ids).toHaveLength(ROWS.length);
    expect(new Set(ids).size).toBe(ROWS.length);
  });

  it("the cursor is keyset, not an offset: a row inserted before it does not shift the next page", () => {
    const q = parseListQuery(posts, { sort: "title", dir: "asc" });
    const first = listPage(posts, ROWS, q);
    const nextQ = parseListQuery(posts, { sort: "title", dir: "asc", cursor: first.next! });
    const before = listPage(posts, ROWS, nextQ).rows.map((r) => r.id);
    const withNew = [...ROWS, row(0, { id: "philosopher/a-new", title: "א חדש" })];
    expect(listPage(posts, withNew, nextQ).rows.map((r) => r.id)).toEqual(before);
  });

  it("a cursor from another view or a tampered one restarts at the first page", () => {
    const a = listPage(posts, ROWS, parseListQuery(posts, { sort: "title" }));
    const other = listPage(posts, ROWS, parseListQuery(posts, { sort: "date", cursor: a.next! }));
    expect(other.cursorReset).toBe(true);
    expect(other.continued).toBe(false);
    const forged = Buffer.from(JSON.stringify({ h: "x", v: "z", id: "z" })).toString("base64url");
    expect(listPage(posts, ROWS, parseListQuery(posts, { cursor: forged })).cursorReset).toBe(true);
    expect(parseListQuery(posts, { cursor: "not base64!" }).cursor).toBeUndefined();
  });
});

describe("search (the site's Hebrew normaliser)", () => {
  const rows: Row[] = [
    row(1, { id: "philosopher/rambam", title: "הַרַמְבַּ\"ם וְהַנְּבוּאָה", text: "" }),
    row(2, { id: "philosopher/kohelet", title: "על קהלת", text: "ספר הכתובים" }),
    row(3, { id: "philosopher/other", title: "משהו אחר", text: "" }),
  ];
  const ids = (q: string) => listPage(posts, rows, parseListQuery(posts, { q })).rows.map((r) => r.id);

  it("ignores niqqud, gershayim and attached prefixes", () => {
    expect(ids("רמבם")).toEqual(["philosopher/rambam"]);
    expect(ids("נבואה")).toEqual(["philosopher/rambam"]);
    expect(ids("בכתובים")).toEqual(["philosopher/kohelet"]);
  });
  it("every word must match; an empty query matches all", () => {
    expect(ids("קהלת רמבם")).toEqual([]);
    expect(ids("")).toHaveLength(3);
  });
});

describe("filters and the allowlist", () => {
  it("filters by type, status, category, series and date range", () => {
    const q = parseListQuery(posts, { type: "study", status: "draft", from: "2026-01-01", to: "2026-01-31" });
    const page = listPage(posts, ROWS, { ...q, limit: 100 });
    expect(page.rows.length).toBeGreaterThan(0);
    for (const r of page.rows) {
      expect(r.type).toBe("study");
      expect(r.status).toBe("draft");
      expect(r.date).toBe("2026-01-01");
    }
    const none = listPage(posts, ROWS, parseListQuery(posts, { series: "none", limit: "100" }));
    expect(none.rows.every((r) => !r.series)).toBe(true);
    const cat = listPage(posts, ROWS, parseListQuery(posts, { category: "kabbalah", limit: "100" }));
    expect(cat.rows.every((r) => r.category === "kabbalah")).toBe(true);
  });

  it("drops values outside the allowlist and filters the collection does not offer", () => {
    const q = parseListQuery(posts, { type: "tweet", status: "x", category: "../etc", from: "1.1.2026", sort: "body", dir: "up", limit: "7", mode: "developer" });
    expect(q).toMatchObject({ type: undefined, status: undefined, category: undefined, from: undefined, sort: "date", dir: "desc", limit: 25, mode: undefined });
    expect(parseListQuery(cv, { type: "post" }).type).toBeUndefined();
  });

  it("queryParams round-trips a view and leaves defaults out", () => {
    const q = parseListQuery(posts, { q: "קהלת", status: "draft", sort: "title", dir: "asc" });
    const p = queryParams(posts, q);
    expect(Object.fromEntries(p)).toEqual({ q: "קהלת", status: "draft", sort: "title", dir: "asc" });
    expect(parseListQuery(posts, Object.fromEntries(p))).toEqual(q);
    expect(queryParams(posts, parseListQuery(posts, {})).toString()).toBe("");
  });
});
