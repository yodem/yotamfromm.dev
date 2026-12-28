// images.proposed.json: one image per existing item, each valid against the shared schema, each file present under
// the size cap with its prompt stored beside it, Hebrew alt text, and no item file touched.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ContentItem, MODES } from "@/lib/schema";
import { SIZE_CAP_BYTES } from "@/lib/images/palette";

const WEB = path.resolve(__dirname, "../..");
const proposed = JSON.parse(fs.readFileSync(path.join(WEB, "content/images.proposed.json"), "utf8")) as Record<string, ContentItem["image"]>;
const briefs = JSON.parse(fs.readFileSync(path.join(WEB, "scripts/images/briefs.json"), "utf8")) as {
  items: Record<string, { mode: string; source: string; title: string; centralIdea: string; concreteImage: string; alt: string }>;
};
const HEBREW = /[֐-׿]/;

describe("scripts/images/briefs.json", () => {
  it("covers every item in content/items, under the item's own mode", () => {
    const existing = MODES.flatMap((m) => {
      const d = path.join(WEB, "content/items", m);
      return fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith(".md")).map((f) => [path.basename(f, ".md"), m]) : [];
    });
    expect(Object.keys(briefs.items).sort()).toEqual(existing.map(([s]) => s).sort());
    for (const [slug, mode] of existing) expect(briefs.items[slug].mode, slug).toBe(mode);
  });
  // r12: alt text is in its item's language: English for the English developer items, Hebrew for the rest
  it("every brief names a real source file, a mode and alt text in its item's language", () => {
    for (const [slug, b] of Object.entries(briefs.items)) {
      expect(fs.existsSync(path.join(WEB, b.source)), slug).toBe(true);
      expect(MODES as readonly string[]).toContain(b.mode);
      const en = /^lang:\s*en\s*$/m.test(fs.readFileSync(path.join(WEB, b.source), "utf8").split(/^---$/m)[1] ?? "");
      if (en) expect(b.alt, slug).not.toMatch(HEBREW);
      else expect(b.alt, slug).toMatch(HEBREW);
      expect(b.concreteImage.trim().length, slug).toBeGreaterThan(20);
    }
  });
});

describe("content/images.proposed.json", () => {
  it("has one valid image per brief", () => {
    expect(Object.keys(proposed).sort()).toEqual(Object.keys(briefs.items).sort());
    for (const [slug, img] of Object.entries(proposed)) {
      expect(ContentItem.shape.image.parse(img), slug).toEqual(img);
      expect(img!.src).toBe(`/media/${slug}/cover.webp`);
    }
  });
  it("each file exists under the cap, with its prompt stored beside it", () => {
    for (const [slug, img] of Object.entries(proposed)) {
      const dir = path.join(WEB, "scripts/images/proposed", slug);
      const size = fs.statSync(path.join(dir, "cover.webp")).size;
      expect(size, slug).toBeLessThanOrEqual(SIZE_CAP_BYTES);
      expect(fs.readFileSync(path.join(dir, "cover.prompt.txt"), "utf8"), slug).toBe(img!.prompt);
    }
  });
  it("alt text is Hebrew UI copy and never says 'phil'", () => {
    for (const [slug, img] of Object.entries(proposed)) {
      expect(img!.alt, slug).toMatch(HEBREW);
      expect(img!.alt.toLowerCase(), slug).not.toContain("phil");
    }
  });
  it("is never 'manual' (that is for Yotam's own uploads)", () => {
    for (const img of Object.values(proposed)) expect(img!.provider).not.toBe("manual");
  });
});
