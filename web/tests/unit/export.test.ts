// r6 G27: the export routes return the right MIME types and safe file names, published pages only; the PDF is a
// well-formed PDF with the Hebrew face embedded and the text in reading order; the .docx is a ZIP with RTL paragraphs.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { inflateRawSync, inflateSync } from "node:zlib";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
vi.setConfig({ testTimeout: 60_000 });
import { hasRtl, visualLine, dirRuns } from "@/lib/agents/bidi";
import { markdownBlocks } from "@/lib/agents/blocks";
import { cleanPagePath } from "@/lib/agents/exporter";
import { loadFont, markdownToPdf } from "@/lib/agents/pdf";
import { crc32 } from "@/lib/agents/zip";
import { GET as exportGET } from "../../src/app/api/export/[format]/route";

let tmp: string;
const prev = process.env.CONTENT_DIR;
const BODY = `## פרק ראשון

טקסט בעברית עם Claude Code ו-(סוגריים) ומספר 2026, **מודגש** ו[קישור](https://example.org/a).

- פריט אחד
- פריט שני

> ציטוט קצר

\`\`\`
npm run build
\`\`\`

הערה[^1].

[^1]: גוף ההערה.
`;

function write(mode: string, slug: string, fm: Record<string, unknown>, body: string) {
  const f = path.join(tmp, "items", mode, `${slug}.md`);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, `---\n${Object.entries(fm).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join("\n")}\n---\n${body}`);
}

beforeAll(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "export-"));
  process.env.CONTENT_DIR = tmp;
  const base = { mode: "philosopher", type: "post", lang: "he", category: "c", publishedAt: "2026-10-01" };
  write("philosopher", "pub-post", { ...base, title: "בין בלעם למשה", summary: "תקציר", status: "published" }, BODY);
  write("philosopher", "draft-post", { ...base, title: "טיוטה", status: "draft" }, "סודי");
});
afterAll(() => {
  process.env.CONTENT_DIR = prev;
  fs.rmSync(tmp, { recursive: true, force: true });
});
beforeEach(() => {
  vi.stubEnv("PREVIEW_DRAFTS", "1");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("E2E_STUB", "");
  vi.stubEnv("DATABASE_URL", "");
  vi.stubEnv("SITE_URL", "https://site.test");
});

const get = (format: string, p: string, extra = "") =>
  exportGET(new Request(`https://site.test/api/export/${format}/?path=${encodeURIComponent(p)}${extra}`), { params: Promise.resolve({ format }) });

/** The files of a ZIP (deflate entries), by walking the local headers. */
function unzip(buf: Buffer): Map<string, string> {
  const out = new Map<string, string>();
  let o = 0;
  while (buf.readUInt32LE(o) === 0x04034b50) {
    const method = buf.readUInt16LE(o + 8);
    const crc = buf.readUInt32LE(o + 14);
    const size = buf.readUInt32LE(o + 18);
    const nameLen = buf.readUInt16LE(o + 26);
    const extra = buf.readUInt16LE(o + 28);
    const name = buf.subarray(o + 30, o + 30 + nameLen).toString("utf8");
    const data = buf.subarray(o + 30 + nameLen + extra, o + 30 + nameLen + extra + size);
    const raw = method === 8 ? inflateRawSync(data) : data;
    expect(crc32(raw)).toBe(crc);
    out.set(name, raw.toString("utf8"));
    o += 30 + nameLen + extra + size;
  }
  return out;
}

describe("export routes", () => {
  it("Markdown: text/markdown, an attachment with an ASCII name plus the UTF-8 title", async () => {
    const res = await get("md", "/philosopher/posts/pub-post/");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
    const cd = res.headers.get("content-disposition")!;
    expect(cd).toMatch(/^attachment; filename="pub-post\.md"; filename\*=UTF-8''/);
    expect(decodeURIComponent(cd.split("''")[1])).toBe("בין בלעם למשה.md");
    expect(await res.text()).toContain("# בין בלעם למשה");
    const copy = await get("md", "/philosopher/posts/pub-post/", "&copy=1");
    expect(copy.headers.get("content-disposition")).toMatch(/^inline;/);
  });

  it("PDF: application/pdf, a well-formed file with the font embedded and ActualText in reading order", async () => {
    const res = await get("pdf", "/philosopher/posts/pub-post/");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("content-disposition")).toMatch(/filename="pub-post\.pdf"/);
    const buf = Buffer.from(await res.arrayBuffer());
    const s = buf.toString("latin1");
    expect(s.startsWith("%PDF-1.7")).toBe(true);
    expect(s.trimEnd().endsWith("%%EOF")).toBe(true);
    for (const k of ["/CIDFontType2", "/Identity-H", "/FontFile2", "/ToUnicode", "/Direction /R2L", "/Lang (he-IL)"]) expect(s).toContain(k);
    // xref offsets point at their objects
    const startxref = Number(s.match(/startxref\n(\d+)/)![1]);
    expect(s.slice(startxref, startxref + 4)).toBe("xref");
    const first = s.slice(startxref).split("\n")[3];
    const off = Number(first.slice(0, 10));
    expect(s.slice(off, off + 7)).toBe("1 0 obj");
    // The first page's text carries the title in logical order as ActualText.
    const m = s.match(/\/Contents (\d+) 0 R/)!;
    const objStart = s.indexOf(`\n${m[1]} 0 obj\n`) + 1;
    const streamStart = s.indexOf("stream\n", objStart) + 7;
    const len = Number(s.slice(objStart, streamStart).match(/\/Length (\d+)/)![1]);
    const content = inflateSync(buf.subarray(streamStart, streamStart + len)).toString("latin1");
    const hex = Buffer.from("בין בלעם למשה", "utf16le").swap16().toString("hex").toUpperCase();
    expect(content).toContain(`/ActualText <FEFF${hex}>`);
  });

  it("Word: the .docx MIME type, a valid ZIP with RTL paragraphs, Hebrew runs and the link", async () => {
    const res = await get("docx", "/philosopher/posts/pub-post/");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    const files = unzip(Buffer.from(await res.arrayBuffer()));
    for (const f of ["[Content_Types].xml", "_rels/.rels", "word/document.xml", "word/styles.xml", "word/_rels/document.xml.rels", "docProps/core.xml"]) {
      expect(files.has(f), f).toBe(true);
    }
    const doc = files.get("word/document.xml")!;
    expect(doc).toContain("<w:bidi/>");
    expect(doc).toContain("<w:rtl/>");
    expect(doc).toContain("בין בלעם למשה");
    expect(doc).toContain('<w:pStyle w:val="Heading1"/>');
    expect(doc).toMatch(/<w:hyperlink r:id="rIdL1">/);
    expect(files.get("word/_rels/document.xml.rels")).toContain('Target="https://example.org/a"');
    // a Latin run is not marked RTL
    expect(doc).toMatch(/<w:r><w:rPr><w:lang w:val="en-US" w:bidi="he-IL"\/><\/w:rPr><w:t xml:space="preserve">Claude Code<\/w:t>/);
  });

  it("drafts, unknown pages, bad paths and unknown formats are 404s", async () => {
    expect((await get("pdf", "/philosopher/posts/draft-post/")).status).toBe(404);
    expect((await get("md", "/philosopher/posts/draft-post/")).status).toBe(404);
    expect((await get("docx", "/nope/")).status).toBe(404);
    expect((await get("md", "/../etc/passwd")).status).toBe(404);
    expect((await get("html", "/philosopher/posts/pub-post/")).status).toBe(404);
    expect(cleanPagePath("//evil.example/")).toBeNull();
    expect(cleanPagePath("/a/b")).toBe("/a/b/");
  });
});

describe("bidi and blocks", () => {
  it("reverses Hebrew runs, keeps Latin and numbers in order, mirrors brackets", () => {
    expect(hasRtl("abc")).toBe(false);
    expect(visualLine("שלום")).toBe("םולש");
    expect(visualLine("גרסה 2026 של Claude Code")).toBe("Claude Code לש 2026 הסרג");
    expect(visualLine("א (ב)")).toBe("(ב) א");
    expect(dirRuns("שלום world").map((r) => r.dir)).toEqual(["rtl", "ltr"]);
    // niqqud stays after its letter
    expect(visualLine("בָּא")).toBe("אבָּ");
  });

  it("markdown → blocks keeps headings, lists, quotes, code and numbered footnotes", () => {
    const kinds = markdownBlocks(BODY).map((b) => b.kind);
    expect(kinds).toEqual(["heading", "para", "item", "item", "quote", "code", "para", "rule", "para"]);
  });

  it("the embedded face covers Hebrew, niqqud and Latin", () => {
    const font = loadFont();
    for (const ch of "אבגדהוזחטיכלמנסעפצקרשתךםןףץ" + "abcXYZ0123456789" + "ִַָּ") {
      expect(font.glyph(ch.codePointAt(0)!), ch).toBeGreaterThan(0);
    }
    expect(markdownToPdf("# א", { title: "א", author: "ב", meta: [], footer: "ג" }).subarray(0, 5).toString()).toBe("%PDF-");
  });
});

describe("Word runs", () => {
  it("keeps numbers inside the RTL run in a Hebrew paragraph", async () => {
    const { markdownToDocx } = await import("@/lib/agents/docx");
    const { inflateRawSync } = await import("node:zlib");
    const buf = markdownToDocx("גרסה 2026 של Claude", { title: "t", author: "a", meta: [] });
    // find word/document.xml
    let o = 0;
    let xml = "";
    while (buf.readUInt32LE(o) === 0x04034b50) {
      const size = buf.readUInt32LE(o + 18);
      const n = buf.readUInt16LE(o + 26);
      const name = buf.subarray(o + 30, o + 30 + n).toString();
      if (name === "word/document.xml") xml = inflateRawSync(buf.subarray(o + 30 + n, o + 30 + n + size)).toString();
      o += 30 + n + size;
    }
    expect(xml).toContain('<w:rtl/><w:lang w:val="en-US" w:bidi="he-IL"/></w:rPr><w:t xml:space="preserve">גרסה 2026 של </w:t>');
    expect(xml).toContain('<w:t xml:space="preserve">Claude</w:t>');
  });
});
