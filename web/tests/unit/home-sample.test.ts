import { describe, expect, it } from "vitest";
import { RECENT_PER_MODE } from "../../src/components/home/config";
import { newestItems } from "../../src/components/home/sample";
import type { Item } from "../../src/lib/schema";

// r6 G2, G3: each mode's section shows its three newest real items.

const item = (p: Partial<Item> & { slug: string }): Item =>
  ({ mode: "together", type: "post", category: "", sample: false, status: "published", publishedAt: "2026-01-01", title: p.slug, ...p }) as Item;

describe("a mode's newest items on the home", () => {
  it("is the three newest real items, order kept, samples left out", () => {
    const items = [
      item({ slug: "a", publishedAt: "2026-05-01" }),
      item({ slug: "s", publishedAt: "2026-04-15", sample: true }),
      item({ slug: "b", publishedAt: "2026-04-01" }),
      item({ slug: "c", publishedAt: "2026-03-01" }),
      item({ slug: "d", publishedAt: "2026-02-01" }),
    ];
    expect(RECENT_PER_MODE).toBe(3);
    expect(newestItems("together", items).map((i) => i.slug)).toEqual(["a", "b", "c"]);
  });

  it("takes only the mode asked for", () => {
    const items = [item({ slug: "dev", mode: "developer" }), item({ slug: "t" })];
    expect(newestItems("together", items).map((i) => i.slug)).toEqual(["t"]);
  });

  it("is empty when a mode has nothing real yet (nothing invented)", () => {
    expect(newestItems("developer", [item({ slug: "x", mode: "developer", sample: true })])).toEqual([]);
  });

  it("philosopher: the Jewish-philosophy lead first, then the rest newest first; no projects", () => {
    const p = (slug: string, publishedAt: string, extra: Partial<Item> = {}) => item({ slug, publishedAt, mode: "philosopher", ...extra });
    const items = [
      p("talmud-new", "2026-06-01", { category: "talmud" }),
      p("project", "2026-05-20", { type: "project" }),
      p("other", "2026-05-01", { category: "jewish-thought-and-society" }),
      p("kabbalah", "2026-04-01", { category: "kabbalah" }),
      p("older", "2026-03-01"),
    ];
    expect(newestItems("philosopher", items).map((i) => i.slug)).toEqual(["kabbalah", "talmud-new", "other"]);
  });
});
