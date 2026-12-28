// Builds the image prompt: one concrete image taken from the piece's own text, the one-line why (the sentence or idea it
// illustrates), the title and central idea, the shared style guide (content/image-style.md) and the colours of the
// item's mode. Pure: the caller reads the guide from disk.
// R1 (round 3): every cover shows something from its own piece. A brief whose concrete image is a generic mode motif
// (a terminal panel, a gold seam thread, endpaper, circles) is refused, and the mode variant is reduced to its colours
// so that the guide's stock materials cannot creep back into every picture.
import type { Mode } from "../schema";

export interface ImagePromptInput {
  mode: Mode;
  title: string;
  centralIdea: string;
  concreteImage: string;
  /** One line naming the sentence or idea of the piece that the concrete image illustrates. */
  why: string;
}

export interface StyleGuide {
  /** Every section that is not a `## Variant: <mode>` section, in order, headings included. */
  shared: string;
  variants: Partial<Record<Mode, string>>;
}

const VARIANT = /^##\s+Variant:\s*(\S+)\s*$/;

export function parseStyleGuide(md: string): StyleGuide {
  const shared: string[] = [];
  const variantLines = new Map<string, string[]>();
  let current = shared;
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  if (lines[0]?.startsWith("# ")) lines.shift(); // the document title is not style
  for (const line of lines) {
    const v = VARIANT.exec(line);
    if (v) {
      current = [];
      variantLines.set(v[1], current);
      continue;
    }
    if (/^##\s/.test(line)) current = shared;
    current.push(line);
  }
  const variants: Partial<Record<Mode, string>> = {};
  for (const [k, body] of variantLines) variants[k as Mode] = body.join("\n").trim();
  return { shared: dropStatusLine(shared.join("\n").trim()).trim(), variants };
}

// The status paragraph under the title is about the file, not the image.
const dropStatusLine = (s: string) => s.replace(/^Status:[\s\S]*?\n\n/, "");

/**
 * Generic mode motifs: the stock objects of the style guide's variants. None of them may be the concrete image (or
 * part of it), because they would make every cover of a mode look alike instead of showing its own piece.
 */
export const GENERIC_MOTIFS: readonly { name: string; re: RegExp }[] = [
  { name: "terminal", re: /\bterminals?\b/i },
  { name: "screen panel", re: /\b(screen|code|dark) (panel|island)s?\b/i },
  { name: "gold or binding thread", re: /\b(gold(en)?|binding)[- ]threads?\b/i },
  { name: "seam", re: /\bseams?\b/i },
  { name: "endpaper", re: /\bend-?papers?\b/i },
  { name: "book cloth", re: /\bbook[- ]cloth\b/i },
  { name: "circles", re: /\b(circles?|discs?|rings? of light)\b/i },
  { name: "abstract shapes", re: /\b(abstract|geometric) (shapes?|forms?|pattern)\b/i },
  { name: "circuit", re: /\bcircuit(ry| board)?\b/i },
];

/** The generic motifs a concrete image uses; empty when it shows only things of its own. */
export function genericMotifs(concreteImage: string): string[] {
  return GENERIC_MOTIFS.filter((m) => m.re.test(concreteImage)).map((m) => m.name);
}

// A variant sentence that names a stock object is dropped; its colours are kept in the colour line.
const MOTIF_SENTENCE = /\b(terminal|thread|seam|stitch\w*|sewn|materials?:)/i;
const HEX = /#[0-9A-Fa-f]{6}\b/g;

/** The mode variant reduced to colour and tone: no stock objects, every colour of the variant kept. */
export function variantColours(variant: string): string {
  const sentences = variant.replace(/\s+/g, " ").trim().split(/(?<=\.)\s+/);
  const kept = sentences.filter((s) => !MOTIF_SENTENCE.test(s));
  const colours = [...new Set(variant.match(HEX) ?? [])];
  return [
    ...kept,
    `Colours (flat ink layers on the paper; they set colour only, never extra objects): ${colours.join(", ")}.`,
  ].join("\n");
}

export function buildImagePrompt(input: ImagePromptInput, styleGuideMd: string): string {
  for (const k of ["title", "centralIdea", "concreteImage", "why"] as const) {
    if (!input[k] || !input[k].trim()) throw new Error(`image prompt: ${k} is empty`);
  }
  if (/[\r\n]/.test(input.why.trim())) throw new Error("image prompt: why must be one line");
  const generic = genericMotifs(input.concreteImage);
  if (generic.length) {
    throw new Error(`image prompt: the concrete image uses a generic mode motif (${generic.join(", ")}); name a thing the piece itself discusses`);
  }
  const guide = parseStyleGuide(styleGuideMd);
  const variant = guide.variants[input.mode];
  if (!variant) throw new Error(`image prompt: the style guide has no variant for mode "${input.mode}"`);
  return [
    "Make one illustration for an article on a personal website.",
    "",
    "THE PIECE",
    `Title (for your understanding only; do not write it in the image): ${input.title.trim()}`,
    `Central idea: ${input.centralIdea.trim()}`,
    `Show this one concrete image from the text: ${input.concreteImage.trim()}`,
    `Why this image (the sentence or idea it illustrates): ${input.why.trim()}`,
    "",
    "STYLE GUIDE (shared by every image on the site)",
    guide.shared,
    "",
    `MODE COLOURS (${input.mode})`,
    variantColours(variant),
    "",
    "SUBJECT RULE: draw only the concrete image above, recognisably. Do not add a terminal or screen panel, a gold or",
    "binding thread, a stitch or seam, circles, discs or abstract shapes unless the concrete image itself names them.",
    "",
    "HARD RULES, AGAIN: no text, letters, numbers or script of any kind; no people, no faces, no hands, no likeness of",
    "anyone; landscape 16:9; one concrete subject on quiet paper.",
  ].join("\n");
}
