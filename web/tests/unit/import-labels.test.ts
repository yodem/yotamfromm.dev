// content/labels.proposed.json: one proposal per imported item, every value inside the schema enums and the
// controlled category list, series orders unique, and nothing applied to the items themselves.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getItems } from "@/lib/items";
import { MODES, TYPES } from "@/lib/schema";

interface Labels {
  mode: string;
  type: string;
  category: string;
  series?: { slug: string; order: number };
  tags?: string[];
}
interface Proposal {
  slug: string;
  title: string;
  current: Labels;
  proposed: Labels & { tags: string[] };
  changes: string[];
  confidence: "high" | "medium" | "low";
  reasons: string[];
  basis: string[];
}
const file = JSON.parse(fs.readFileSync(path.join(process.cwd(), "content", "labels.proposed.json"), "utf8")) as {
  status: string;
  categories: Record<string, { he: string; modes: string[] }>;
  series: Record<string, { he: string; mode: string; basis: string }>;
  items: Proposal[];
};
// Proposals cover the imported items only (source drive / religousphilosophy), not Phase 1's migrated ones.
const items = getItems({ includeDrafts: true }).filter((i) => ["drive", "religousphilosophy"].includes(i.source?.kind ?? ""));
const hebrew = /[א-ת]/;

describe("labels.proposed.json", () => {
  it("is a proposal", () => expect(file.status).toBe("proposed"));

  it("has exactly one proposal per imported item", () => {
    const p = file.items.map((i) => i.slug).sort();
    expect(new Set(p).size).toBe(p.length);
    expect(p).toEqual(items.map((i) => i.slug).sort());
  });

  it("'current' matches the item files, so nothing was applied", () => {
    const bySlug = new Map(items.map((i) => [i.slug, i]));
    for (const p of file.items) {
      const i = bySlug.get(p.slug)!;
      expect({ mode: p.current.mode, type: p.current.type, category: p.current.category, series: p.current.series }, p.slug).toEqual({
        mode: i.mode,
        type: i.type,
        category: i.category,
        series: i.series,
      });
    }
  });

  it("every proposed mode and type is in the schema, every category in the controlled list", () => {
    for (const p of file.items) {
      expect(MODES, p.slug).toContain(p.proposed.mode);
      expect(TYPES, p.slug).toContain(p.proposed.type);
      expect(Object.keys(file.categories), p.slug).toContain(p.proposed.category);
      expect(file.categories[p.proposed.category].modes, p.slug).toContain(p.proposed.mode);
    }
  });

  it("the category list is small, Hebrew-named and never says phil", () => {
    const n = Object.keys(file.categories).length;
    expect(n).toBeGreaterThan(3);
    expect(n).toBeLessThanOrEqual(15);
    for (const [slug, c] of Object.entries(file.categories)) {
      expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(c.he).toMatch(hebrew);
    }
    expect(JSON.stringify(file)).not.toMatch(/\bphil\b/i);
  });

  it("series exist, match the mode, and their orders are unique and start at 1", () => {
    const bySeries = new Map<string, number[]>();
    for (const p of file.items) {
      const s = p.proposed.series;
      if (!s) continue;
      expect(file.series[s.slug], p.slug).toBeDefined();
      expect(file.series[s.slug].mode, p.slug).toBe(p.proposed.mode);
      bySeries.set(s.slug, [...(bySeries.get(s.slug) ?? []), s.order]);
    }
    for (const [slug, orders] of bySeries) {
      const sorted = [...orders].sort((a, b) => a - b);
      expect(sorted, slug).toEqual(sorted.map((_, k) => k + 1));
    }
    expect(bySeries.get("yahadutechnologia")).toHaveLength(29);
  });

  it("every item gets 1-6 Hebrew-or-named tags, and 'changes' lists exactly the fields that differ", () => {
    for (const p of file.items) {
      expect(p.proposed.tags.length, p.slug).toBeGreaterThan(0);
      expect(p.proposed.tags.length, p.slug).toBeLessThanOrEqual(6);
      const differ = (["mode", "type", "category", "series"] as const).filter(
        (k) => JSON.stringify(p.proposed[k]) !== JSON.stringify(p.current[k]),
      );
      expect(p.changes, p.slug).toEqual(differ);
      if (p.changes.length) expect(p.reasons.length, p.slug).toBeGreaterThan(0);
      for (const r of [...p.reasons, ...p.basis]) expect(r, p.slug).toMatch(hebrew);
    }
  });

  it("cross-over pieces (the יהדוטכנולוגיה series) are proposed for 'together'", () => {
    for (const p of file.items.filter((i) => i.slug.startsWith("yahadutechnologia-"))) expect(p.proposed.mode).toBe("together");
  });
});
