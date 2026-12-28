// The PDF export (r6 G27), generated on the server with no dependency and no browser: A4, right-to-left Hebrew by
// default (PdfInfo.lang "en": left-to-right English, text at the left edge),
// the site's display face (Frank Ruhl Libre, OFL, fonts/OFL.txt) embedded whole as a CIDFontType2 / Identity-H font
// with a ToUnicode map. Lines are wrapped in logical order and drawn in visual order (bidi.ts); every line also
// carries its logical text as /ActualText, so copying from the PDF gives the text in reading order.
// Known limit: there is no OpenType shaping, so niqqud sits at the font's default mark position (close, not exact).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";
import { hasRtl, visualLine, type Dir } from "./bidi";
import { markdownBlocks, runsText, type Block } from "./blocks";
import { parseTtf, type TtfFont } from "./ttf";

export const PDF_TYPE = "application/pdf";

const FONT_FILE = "FrankRuhlLibre-wght.ttf";
let fontCache: TtfFont | null = null;

/** The embedded face, read once. Next traces the file through the import.meta.url reference. */
export function loadFont(): TtfFont {
  if (fontCache) return fontCache;
  const candidates: string[] = [];
  try {
    candidates.push(fileURLToPath(new URL(`./fonts/${FONT_FILE}`, import.meta.url)));
  } catch {
    /* bundled without a file: URL */
  }
  candidates.push(path.join(process.cwd(), "src", "lib", "agents", "fonts", FONT_FILE));
  for (const c of candidates) {
    try {
      fontCache = parseTtf(new Uint8Array(fs.readFileSync(c)));
      return fontCache;
    } catch {
      /* try the next */
    }
  }
  throw new Error("pdf: font file missing");
}

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN_X = 62;
const MARGIN_TOP = 64;
const MARGIN_BOTTOM = 70;
const TEXT_W = PAGE_W - 2 * MARGIN_X;

interface Style {
  size: number;
  lead: number;
  before: number;
  after: number;
  indent: number;
  bold: boolean;
  color: [number, number, number];
  base?: Dir;
}

const INK: [number, number, number] = [0.165, 0.129, 0.106]; // DESIGN.md sepia (philosopher text)
const MUTED: [number, number, number] = [0.353, 0.29, 0.247]; // muted sepia
const GOLD: [number, number, number] = [0.69, 0.541, 0.243]; // the binding thread

function styleOf(b: Block): Style {
  switch (b.kind) {
    case "heading":
      return b.level <= 1
        ? { size: 22, lead: 1.3, before: 6, after: 10, indent: 0, bold: true, color: INK }
        : b.level === 2
          ? { size: 16, lead: 1.35, before: 14, after: 6, indent: 0, bold: true, color: INK }
          : { size: 13.5, lead: 1.4, before: 10, after: 4, indent: 0, bold: true, color: INK };
    case "meta":
      return { size: 9.5, lead: 1.5, before: 0, after: 2, indent: 0, bold: false, color: MUTED };
    case "quote":
      return { size: 11.5, lead: 1.6, before: 2, after: 8, indent: 18, bold: false, color: MUTED };
    case "item":
      return { size: 11.5, lead: 1.6, before: 0, after: 3, indent: 14 * (b.depth + 1), bold: false, color: INK };
    case "code":
      return { size: 9.5, lead: 1.45, before: 2, after: 8, indent: 0, bold: false, color: INK, base: "ltr" };
    default:
      return { size: 11.5, lead: 1.6, before: 0, after: 8, indent: 0, bold: false, color: INK };
  }
}

const MARK = /\p{M}/u;
const IGNORED = /[​-‏‪-‮⁦-⁩﻿]/;

interface Line {
  text: string;
  style: Style;
  base: Dir;
  /** Space before this line (paragraph spacing). */
  gap: number;
}

export interface PdfInfo {
  title: string;
  author: string;
  /** Lines under the first heading (date, URL). */
  meta: string[];
  /** Small text at the foot of every page. */
  footer: string;
  /** The document's language: "he" (default, right-to-left page) or "en" (left-to-right page). */
  lang?: "he" | "en";
}

class Writer {
  private used = new Map<number, string>();
  private markGids = new Set<number>();
  constructor(private font: TtfFont) {}

  private gidOf(ch: string): number {
    const gid = this.font.glyph(ch.codePointAt(0)!);
    if (!this.used.has(gid)) this.used.set(gid, ch);
    if (MARK.test(ch)) this.markGids.add(gid);
    return gid;
  }

  /** Width in points of a logical string (marks have no advance). */
  width(s: string, size: number): number {
    let w = 0;
    for (const ch of s) {
      if (IGNORED.test(ch) || MARK.test(ch)) continue;
      w += this.font.advance(this.font.glyph(ch.codePointAt(0)!));
    }
    return (w * size) / this.font.unitsPerEm;
  }

  /** The glyph ids of a visual string, as a PDF hex string. */
  hex(visual: string): string {
    let out = "";
    for (const ch of visual) {
      if (IGNORED.test(ch) || ch === "\n") continue;
      out += this.gidOf(ch).toString(16).padStart(4, "0");
    }
    return `<${out}>`;
  }

  widths(): string {
    const gids = [...this.used.keys()].sort((a, b) => a - b);
    const scale = 1000 / this.font.unitsPerEm;
    return gids.map((g) => `${g} [${this.markGids.has(g) ? 0 : Math.round(this.font.advance(g) * scale)}]`).join(" ");
  }

  toUnicode(): string {
    const entries = [...this.used.entries()].sort((a, b) => a[0] - b[0]);
    const chunks: string[] = [];
    for (let i = 0; i < entries.length; i += 100) {
      const part = entries.slice(i, i + 100);
      chunks.push(`${part.length} beginbfchar\n${part.map(([g, ch]) => `<${g.toString(16).padStart(4, "0")}> ${utf16Hex(ch)}`).join("\n")}\nendbfchar`);
    }
    return `/CIDInit /ProcSet findresource begin
12 dict begin
begincmap
/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def
/CMapName /Adobe-Identity-UCS def
/CMapType 2 def
1 begincodespacerange
<0000> <FFFF>
endcodespacerange
${chunks.join("\n")}
endcmap
CMapName currentdict /CMap defineresource pop
end
end`;
  }
}

function utf16Hex(s: string, bom = false): string {
  let out = bom ? "FEFF" : "";
  for (let i = 0; i < s.length; i++) out += s.charCodeAt(i).toString(16).padStart(4, "0").toUpperCase();
  return `<${out}>`;
}

const num = (n: number) => (Math.round(n * 100) / 100).toString();

/** Greedy wrapping in logical order; a word longer than the line is cut by characters. */
function wrap(w: Writer, text: string, size: number, max: number): string[] {
  const out: string[] = [];
  for (const hard of text.split("\n")) {
    const words = hard.split(/ +/).filter((x) => x.length);
    let line = "";
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (w.width(next, size) <= max) {
        line = next;
        continue;
      }
      if (line) out.push(line);
      if (w.width(word, size) <= max) {
        line = word;
        continue;
      }
      let piece = "";
      for (const ch of word) {
        if (piece && w.width(piece + ch, size) > max && !MARK.test(ch)) {
          out.push(piece);
          piece = "";
        }
        piece += ch;
      }
      line = piece;
    }
    out.push(line);
  }
  return out;
}

function layout(w: Writer, blocks: Block[]): Line[] {
  const lines: Line[] = [];
  for (const b of blocks) {
    const style = styleOf(b);
    if (b.kind === "rule") {
      lines.push({ text: "", style: { ...style, size: 6, lead: 1, before: 6, after: 6 }, base: "rtl", gap: 6 });
      continue;
    }
    const raw = b.kind === "code" ? b.text : b.kind === "item" ? `${b.ordered ? `${b.index}.` : "•"} ${runsText(b.runs)}` : runsText(b.runs);
    const text = raw.replace(/\t/g, "  ");
    const base: Dir = style.base ?? (hasRtl(text) ? "rtl" : "ltr");
    wrap(w, text, style.size, TEXT_W - style.indent).forEach((t, i) => {
      lines.push({ text: t, style, base, gap: i === 0 ? style.before : 0 });
    });
    lines.push({ text: "", style: { ...style, size: 0, lead: 0 }, base, gap: style.after });
  }
  return lines;
}

/** The PDF bytes for a page's Markdown. */
export function markdownToPdf(markdown: string, info: PdfInfo, font: TtfFont = loadFont()): Buffer {
  const w = new Writer(font);
  const ltrPage = info.lang === "en";
  const blocks = markdownBlocks(markdown);
  const firstHeading = blocks.findIndex((b) => b.kind === "heading");
  const metaBlocks: Block[] = info.meta.map((m) => ({ kind: "meta", runs: [{ text: m }] }));
  const all =
    firstHeading >= 0 ? [...blocks.slice(0, firstHeading + 1), ...metaBlocks, ...blocks.slice(firstHeading + 1)] : [...metaBlocks, ...blocks];
  const lines = layout(w, all);

  // Paginate and draw.
  const pages: string[][] = [[]];
  let y = PAGE_H - MARGIN_TOP;
  for (const line of lines) {
    const h = line.style.size * line.style.lead;
    y -= line.gap;
    if (h === 0) continue;
    if (y - h < MARGIN_BOTTOM) {
      pages.push([]);
      y = PAGE_H - MARGIN_TOP;
    }
    y -= h;
    const ops = pages[pages.length - 1];
    if (!line.text) {
      // a thematic break: a short gold hairline at the start edge
      ops.push(
        ltrPage
          ? `q ${GOLD.map(num).join(" ")} RG 0.6 w ${num(MARGIN_X)} ${num(y + h / 2)} m ${num(MARGIN_X + 120)} ${num(y + h / 2)} l S Q`
          : `q ${GOLD.map(num).join(" ")} RG 0.6 w ${num(PAGE_W - MARGIN_X - 120)} ${num(y + h / 2)} m ${num(PAGE_W - MARGIN_X)} ${num(y + h / 2)} l S Q`,
      );
      continue;
    }
    const visual = visualLine(line.text, line.base);
    const width = w.width(line.text, line.style.size);
    // Everything sits at the right edge (a Hebrew page), code blocks excepted; a Latin-only line (a URL) too.
    const x = ltrPage || line.style.base === "ltr" ? MARGIN_X + line.style.indent : PAGE_W - MARGIN_X - line.style.indent - width;
    const baseline = y + (h - line.style.size) / 2 + line.style.size * 0.22;
    const color = line.style.color.map(num).join(" ");
    const bold = line.style.bold ? `2 Tr ${num(line.style.size / 40)} w ${color} RG` : "0 Tr";
    ops.push(
      `/Span << /ActualText ${utf16Hex(line.text, true)} >> BDC BT /F1 ${num(line.style.size)} Tf ${color} rg ${bold} ${num(x)} ${num(baseline)} Td ${w.hex(visual)} Tj ET EMC`,
    );
  }
  // Footers: the page number and the site line, centred.
  pages.forEach((ops, i) => {
    const label = `${info.footer} · ${i + 1}/${pages.length}`;
    const vis = visualLine(label, "rtl");
    const width = w.width(label, 8.5);
    ops.push(`BT /F1 8.5 Tf ${MUTED.map(num).join(" ")} rg 0 Tr ${num((PAGE_W - width) / 2)} ${num(MARGIN_BOTTOM / 2)} Td ${w.hex(vis)} Tj ET`);
  });

  // Objects. 1 catalog, 2 pages, 3 Type0, 4 CIDFont, 5 descriptor, 6 font file, 7 ToUnicode, 8 info, then pages.
  const objs: (string | Buffer)[] = [];
  const set = (id: number, body: string | Buffer) => (objs[id] = body);
  const stream = (dict: string, data: Buffer) => Buffer.concat([Buffer.from(`<< ${dict} /Length ${data.length} >>\nstream\n`, "latin1"), data, Buffer.from("\nendstream", "latin1")]);
  const pageIds = pages.map((_, i) => 9 + i * 2);
  set(1, `<< /Type /Catalog /Pages 2 0 R /Lang (${ltrPage ? "en-US" : "he-IL"}) /ViewerPreferences << /Direction /${ltrPage ? "L2R" : "R2L"} /DisplayDocTitle true >> >>`);
  set(2, `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`);
  pages.forEach((ops, i) => {
    const id = pageIds[i];
    set(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(PAGE_W)} ${num(PAGE_H)}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${id + 1} 0 R >>`);
    set(id + 1, stream("/Filter /FlateDecode", deflateSync(Buffer.from(ops.join("\n"), "latin1"))));
  });
  // The font objects come after the pages are drawn, so the widths and the ToUnicode map cover every glyph used.
  const scale = 1000 / font.unitsPerEm;
  const fname = "FrankRuhlLibre";
  set(3, `<< /Type /Font /Subtype /Type0 /BaseFont /${fname} /Encoding /Identity-H /DescendantFonts [4 0 R] /ToUnicode 7 0 R >>`);
  set(
    4,
    `<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${fname} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor 5 0 R /CIDToGIDMap /Identity /DW 500 /W [${w.widths()}] >>`,
  );
  set(
    5,
    `<< /Type /FontDescriptor /FontName /${fname} /Flags 32 /FontBBox [${font.bbox.map((v) => Math.round(v * scale)).join(" ")}] /ItalicAngle 0 /Ascent ${Math.round(font.ascender * scale)} /Descent ${Math.round(font.descender * scale)} /CapHeight ${Math.round(font.capHeight * scale)} /StemV 80 /FontFile2 6 0 R >>`,
  );
  const fontBytes = Buffer.from(font.bytes);
  set(6, stream(`/Filter /FlateDecode /Length1 ${fontBytes.length}`, deflateSync(fontBytes)));
  set(7, stream("/Filter /FlateDecode", deflateSync(Buffer.from(w.toUnicode(), "latin1"))));
  set(8, `<< /Title ${utf16Hex(info.title, true)} /Author ${utf16Hex(info.author, true)} /Producer (yotam-site) >>`);

  const parts: Buffer[] = [Buffer.from("%PDF-1.7\n%\xE2\xE3\xCF\xD3\n", "latin1")];
  let offset = parts[0].length;
  const offsets: number[] = [];
  for (let id = 1; id < objs.length; id++) {
    const body = objs[id];
    const chunk = Buffer.concat([
      Buffer.from(`${id} 0 obj\n`, "latin1"),
      typeof body === "string" ? Buffer.from(body, "latin1") : body,
      Buffer.from("\nendobj\n", "latin1"),
    ]);
    offsets[id] = offset;
    parts.push(chunk);
    offset += chunk.length;
  }
  const xref = [`xref\n0 ${objs.length}\n0000000000 65535 f \n`, ...offsets.slice(1).map((o) => `${String(o).padStart(10, "0")} 00000 n \n`)].join("");
  parts.push(Buffer.from(`${xref}trailer\n<< /Size ${objs.length} /Root 1 0 R /Info 8 0 R >>\nstartxref\n${offset}\n%%EOF\n`, "latin1"));
  return Buffer.concat(parts);
}
