// G3: category and series names live only in content/labels.json. The message files carry no copy, and labelNames()
// serves he and en from labels.json, falling back to the slug for an unlisted one.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { labelNames } from "@/components/labels";

const WEB = path.resolve(__dirname, "../..");
const read = (f: string) => JSON.parse(fs.readFileSync(path.join(WEB, f), "utf8"));
const labels = read("content/labels.json") as {
  categories: Record<string, { he: string; en: string }>;
  series: Record<string, { he: string; en: string }>;
};

describe("labels single source", () => {
  it("labels.json has the 19 categories and 5 series, each with he and en", () => {
    expect(Object.keys(labels.categories)).toHaveLength(19);
    expect(Object.keys(labels.series)).toHaveLength(5);
  });
  it("neither message file has a categories or series block, nor lists them in _scope", () => {
    for (const f of ["messages/he.json", "messages/en.json"]) {
      const m = read(f);
      expect(m.categories, f).toBeUndefined();
      expect(m.series, f).toBeUndefined();
      expect(m._scope ?? [], f).not.toContain("categories");
      expect(m._scope ?? [], f).not.toContain("series");
    }
  });
  it("labelNames serves he by default and en on request", async () => {
    const he = await labelNames("he");
    const en = await labelNames("en");
    for (const [k, v] of Object.entries(labels.categories)) {
      expect(he.category(k)).toBe(v.he);
      expect(en.category(k)).toBe(v.en);
    }
    for (const [k, v] of Object.entries(labels.series)) {
      expect(he.series(k)).toBe(v.he);
      expect(en.series(k)).toBe(v.en);
    }
  });
  it("an unlisted slug falls back to itself", async () => {
    const he = await labelNames("he");
    expect(he.category("no-such")).toBe("no-such");
    expect(he.series("no-such")).toBe("no-such");
  });
});
