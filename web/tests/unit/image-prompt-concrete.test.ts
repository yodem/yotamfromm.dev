// R1 (round 3): every cover shows something from its own piece. The prompt builder refuses a generic mode motif as
// the concrete image and keeps the style guide's stock materials (terminal panel, gold seam thread) out of the prompt;
// every brief in briefs.json names a concrete image, a one-line why, and an anchor quoted verbatim from its own item.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildImagePrompt, genericMotifs, parseStyleGuide, variantColours } from "@/lib/images/prompt";
import { MODES } from "@/lib/schema";

const WEB = path.resolve(__dirname, "../..");
const STYLE = fs.readFileSync(path.join(WEB, "../content/image-style.md"), "utf8");
type Brief = { mode: (typeof MODES)[number]; source: string; title: string; centralIdea: string; concreteImage: string; why: string; anchor: string; alt: string };
const briefs = JSON.parse(fs.readFileSync(path.join(WEB, "scripts/images/briefs.json"), "utf8")) as { items: Record<string, Brief> };

const base = {
  title: "סוכה",
  centralIdea: "a roof that lets the stars through",
  concreteImage: "a roof of loose palm fronds with gaps showing the night sky",
  why: "the schach that must leave the stars visible",
};

// Text of an item for the anchor check: no markdown emphasis, links reduced to their text, whitespace collapsed.
const plain = (s: string) =>
  s
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`>#]/g, "")
    .replace(/\s+/g, " ");

describe("generic mode motifs are rejected", () => {
  const generic = [
    "a dark terminal island with a teal cable",
    "a small dark terminal panel beside a book",
    "a closed book tied with a gold thread",
    "two halves joined by a binding thread",
    "a gold seam between two pages",
    "a candle on warm endpaper",
    "a red book cloth swatch",
    "three overlapping circles in rose and teal",
    "a single rose disc on a page",
    "abstract shapes in the mode colours",
  ];
  for (const c of generic) {
    it(`refuses "${c}"`, () => {
      expect(genericMotifs(c).length).toBeGreaterThan(0);
      expect(() => buildImagePrompt({ ...base, concreteImage: c, mode: "together" }, STYLE)).toThrow(/generic mode motif/);
    });
  }
  it("accepts a concrete thing from the piece", () => {
    expect(genericMotifs(base.concreteImage)).toEqual([]);
    expect(() => buildImagePrompt({ ...base, mode: "together" }, STYLE)).not.toThrow();
  });
});

describe("the prompt carries the why and keeps stock materials out", () => {
  for (const mode of MODES) {
    it(`${mode}: no terminal or seam thread unless the brief names one; the why is in the prompt`, () => {
      const p = buildImagePrompt({ ...base, mode }, STYLE);
      const piece = p.slice(0, p.indexOf("STYLE GUIDE"));
      expect(piece).toContain(`Why this image (the sentence or idea it illustrates): ${base.why}`);
      const colours = p.slice(p.indexOf("MODE COLOURS"), p.indexOf("SUBJECT RULE"));
      expect(colours).not.toMatch(/terminal|thread|seam|stitch|materials:/i);
      expect(p).toMatch(/SUBJECT RULE: draw only the concrete image above/);
    });
  }
  it("variantColours keeps every colour of the variant", () => {
    const g = parseStyleGuide(STYLE);
    for (const m of MODES) {
      for (const hex of g.variants[m]!.match(/#[0-9A-F]{6}/gi)!) expect(variantColours(g.variants[m]!), `${m} ${hex}`).toContain(hex);
    }
  });
  it("refuses a why that is empty or longer than one line", () => {
    expect(() => buildImagePrompt({ ...base, why: " ", mode: "developer" }, STYLE)).toThrow(/why/);
    expect(() => buildImagePrompt({ ...base, why: "one\ntwo", mode: "developer" }, STYLE)).toThrow(/one line/);
  });
});

describe("scripts/images/briefs.json (the real briefs)", () => {
  for (const [slug, b] of Object.entries(briefs.items)) {
    it(`${slug}: a concrete image from its own text, a one-line why and a verbatim anchor`, () => {
      expect(genericMotifs(b.concreteImage), `${slug} concreteImage`).toEqual([]);
      expect(b.why?.trim().length ?? 0, `${slug} why`).toBeGreaterThan(15);
      expect(b.why, `${slug} why`).not.toMatch(/[\r\n]/);
      expect(b.anchor?.trim().length ?? 0, `${slug} anchor`).toBeGreaterThan(5);
      const text = plain(fs.readFileSync(path.join(WEB, b.source), "utf8"));
      expect(text, `${slug}: anchor "${b.anchor}" is not in ${b.source}`).toContain(plain(b.anchor).trim());
      expect(() => buildImagePrompt({ ...b }, STYLE), slug).not.toThrow();
    });
  }
});
