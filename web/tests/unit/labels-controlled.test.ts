// R2 P5: content/labels.json is the controlled list of categories and series. Every item uses a listed category in
// a listed mode and a listed series, and labels.json carries the Hebrew and English name of each (the message files no
// longer hold them), so no raw slug ever reaches the page.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getItems } from "@/lib/items";

const WEB = path.resolve(__dirname, "../..");
const labels = JSON.parse(fs.readFileSync(path.join(WEB, "content/labels.json"), "utf8")) as {
  categories: Record<string, { he: string; en: string; modes: string[] }>;
  series: Record<string, { he: string; en: string; modes?: string[] }>;
};
describe("controlled labels", () => {
  const items = getItems({ includeDrafts: true });
  it("every item's category is listed, for its mode", () => {
    for (const i of items) {
      const c = labels.categories[i.category];
      expect(c, `${i.mode}/${i.slug}: ${i.category}`).toBeTruthy();
      expect(c.modes, `${i.mode}/${i.slug}`).toContain(i.mode);
    }
  });
  it("every item's series is listed", () => {
    for (const i of items.filter((x) => x.series)) {
      expect(labels.series[i.series!.slug], `${i.mode}/${i.slug}: ${i.series!.slug}`).toBeTruthy();
    }
  });
  it("every category and series has a non-empty he and en name in labels.json", () => {
    for (const kind of ["categories", "series"] as const) {
      for (const [k, v] of Object.entries(labels[kind])) {
        expect(v.he.trim(), `${kind}.${k}.he`).not.toBe("");
        expect(v.en.trim(), `${kind}.${k}.en`).not.toBe("");
      }
    }
  });
});
