// The real imported corpus (content/items/**): every file parses against the ContentItem schema, is a Hebrew
// item with a source note. Round 6 (G12) published everything except the personal-detail items, which stay draft.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getItems, getPublished } from "@/lib/items";
import { cvFactHeld } from "@/lib/cms/schemas";
import { MODES } from "@/lib/schema";

const itemsDir = path.join(process.cwd(), "content", "items");
const files = MODES.flatMap((m) => {
  const d = path.join(itemsDir, m);
  return fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith(".md")).map((f) => `${m}/${f}`) : [];
});
// The import's items are the ones sourced from Drive or religousphilosophy. Phase 1's migrated items
// (source.kind "manual") live beside them under content/items and are checked by items-migrated.test.ts.
const IMPORTED = new Set(["drive", "religousphilosophy"]);
// G12: the imported items that hold private data stay draft (content/import-report.md, "Round 6 publishing").
const HELD: string[] = []; // yahadutechnologia-01 and -13: published by Yotam in admin, 2026-11-03; israel-wars-final-essay: published by Yotam in admin, 2026-12-03
const imported = () => getItems({ includeDrafts: true }).filter((i) => IMPORTED.has(i.source?.kind ?? ""));

describe("imported content items", () => {
  it("exist", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it("all parse, and every one is Hebrew with a source", () => {
    const items = imported();
    expect(items.length).toBeGreaterThan(0);
    expect(getItems({ includeDrafts: true }).length).toBe(files.length);
    for (const i of items) {
      expect(i.lang, i.slug).toBe("he");
      expect(i.source?.ref, i.slug).toBeTruthy();
      expect(i.body.trim().length, i.slug).toBeGreaterThan(0);
    }
  });

  it("G12: every imported item is published except the personal-detail ones, which stay out of getPublished", () => {
    for (const i of imported()) expect(i.status, i.slug).toBe(HELD.includes(i.slug) ? "draft" : "published");
    const out = new Set(getPublished().map((i) => i.slug));
    for (const slug of HELD) expect(out.has(slug), slug).toBe(false);
  });

  it("slugs are ASCII and unique", () => {
    const slugs = getItems({ includeDrafts: true }).map((i) => i.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("cv facts have a source and flags; a flagged fact stays draft, the rest are published (G25)", () => {
    const cv = JSON.parse(fs.readFileSync(path.join(process.cwd(), "content", "cv-facts.json"), "utf8"));
    expect(cv.facts.length).toBeGreaterThan(0);
    for (const f of cv.facts) {
      expect(f.status, f.id).toBe(cvFactHeld(f.flags) ? "draft" : "published");
      // imported facts name their Drive file; r8 facts come from Yotam himself (or a public repo) and name a note
      expect(f.source.fileId || f.source.note, f.id).toBeTruthy();
      expect(Array.isArray(f.flags)).toBe(true);
      expect(f.text).toMatch(/[֐-׿]/);
    }
    // the AI-enablement CV is disputed: every fact from it carries the flag
    for (const f of cv.facts.filter((x: { cv: string }) => x.cv === "ai-enablement"))
      expect(f.flags).toContain("source-disputed");
  });

  it("no phone number or e-mail address was imported", () => {
    const all = [
      fs.readFileSync(path.join(process.cwd(), "content", "cv-facts.json"), "utf8"),
      ...files.map((f) => fs.readFileSync(path.join(itemsDir, f), "utf8")),
    ].join("\n");
    expect(all).not.toMatch(/(?<!\d)05\d[\s-]*\d{3}[\s-]*\d{4}(?!\d)/); // Israeli mobile, not inside longer ids
    expect(all).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
  });
});
