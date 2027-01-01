import { describe, expect, it } from "vitest";
import { canSortByRead, orderOf, parseSort, withSort } from "@/components/ui/sort-order";
import { byCreated } from "@/lib/created";

describe("?sort=", () => {
  it("reads oldest and read; anything else is newest", () => {
    expect(parseSort("?sort=oldest")).toBe("oldest");
    expect(parseSort("?a=1&sort=read")).toBe("read");
    for (const search of ["", "?sort=", "?sort=newest", "?sort=OLDEST", "?sort=title"]) expect(parseSort(search), search).toBe("newest");
  });

  it("writes it keeping the other parameters and the hash; newest writes nothing", () => {
    expect(withSort("https://x.test/a/?q=1#h", "oldest")).toBe("https://x.test/a/?q=1&sort=oldest#h");
    expect(withSort("https://x.test/a/?sort=read&q=1#h", "newest")).toBe("https://x.test/a/?q=1#h");
    expect(withSort("https://x.test/a/?sort=oldest", "read")).toBe("https://x.test/a/?sort=read");
  });
});

describe("the orders", () => {
  it("oldest is the exact reverse, so parts of one day read 1, 2, 3", () => {
    const parts = [1, 2, 3].map((order) => ({ slug: `p${order}`, publishedAt: "2026-09-18", series: { order } }));
    const newest = [...parts].sort(byCreated);
    expect(orderOf(3, "oldest").map((i) => newest[i].series.order)).toEqual([1, 2, 3]);
    expect(orderOf(3, "newest")).toEqual([0, 1, 2]);
  });

  it("most read puts the views first; ties stay newest first", () => {
    expect(orderOf(5, "read", [0, 7, 3, 7, 0])).toEqual([1, 3, 2, 0, 4]);
    expect(orderOf(3, "read", null)).toEqual([0, 1, 2]);
  });

  it("offers most read once the counts are loaded and one item has a view, a two-item list too", () => {
    expect(canSortByRead(undefined)).toBe(false);
    expect(canSortByRead(null)).toBe(false);
    expect(canSortByRead([0, 0, 0])).toBe(false);
    expect(canSortByRead([0, 1])).toBe(true);
    expect(canSortByRead([5, 5, 0, 0])).toBe(true);
  });
});
