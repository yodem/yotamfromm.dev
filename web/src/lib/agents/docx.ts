// The Word export (r6 G27): a page's Markdown as a .docx with right-to-left paragraphs (<w:bidi/>), right-to-left
// Hebrew runs (<w:rtl/>, lang he-IL) and left-to-right Latin runs, hyperlinks kept. Hand-written OOXML in a ZIP
// (zip.ts): no dependency.
import { dirRuns, hasRtl } from "./bidi";
import { markdownBlocks, runsText, type Block, type Run } from "./blocks";
import { zip } from "./zip";

export const DOCX_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");

const FONT = "Frank Ruhl Libre";
const CS_FONT = "Frank Ruhl Libre";
const CODE_FONT = "Consolas";

export interface DocxMeta {
  title: string;
  author: string;
  /** Lines shown under the title (date, URL). */
  meta: string[];
}

class Rels {
  private links: string[] = [];
  add(url: string): string {
    const id = `rIdL${this.links.length + 1}`;
    this.links.push(`<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${esc(url)}" TargetMode="External"/>`);
    return id;
  }
  xml(): string {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${this.links.join("")}</Relationships>`;
  }
}

/** One <w:r> per direction run; the element order inside rPr follows the schema. */
function runsXml(runs: Run[], rels: Rels, paraRtl: boolean): string {
  return runs
    .map((r) => {
      // In an RTL paragraph only Latin words leave the RTL run: numbers stay inside it (Word orders them itself, and
      // a separate LTR run of digits renders with the wrong font and spacing).
      const pieces = r.code
        ? [{ text: r.text, dir: "ltr" as const }]
        : dirRuns(r.text, paraRtl ? "rtl" : "ltr")
            .map((p) => (paraRtl && p.dir === "ltr" && !/\p{L}/u.test(p.text) ? { ...p, dir: "rtl" as const } : p))
            .reduce<{ text: string; dir: "rtl" | "ltr" }[]>((acc, p) => {
              const last = acc[acc.length - 1];
              if (last && last.dir === p.dir) last.text += p.text;
              else acc.push({ ...p });
              return acc;
            }, []);
      const inner = pieces
        .map((p) => {
          const rtl = p.dir === "rtl";
          const rPr = [
            r.href ? `<w:rStyle w:val="Hyperlink"/>` : "",
            r.code ? `<w:rFonts w:ascii="${CODE_FONT}" w:hAnsi="${CODE_FONT}" w:cs="${CODE_FONT}"/>` : "",
            r.bold ? "<w:b/><w:bCs/>" : "",
            r.italic ? "<w:i/><w:iCs/>" : "",
            rtl ? "<w:rtl/>" : "",
            `<w:lang w:val="en-US" w:bidi="he-IL"/>`,
          ].join("");
          const parts = p.text.split("\n");
          const t = parts.map((x, i) => `${i ? "<w:br/>" : ""}<w:t xml:space="preserve">${esc(x)}</w:t>`).join("");
          return `<w:r><w:rPr>${rPr}</w:rPr>${t}</w:r>`;
        })
        .join("");
      if (r.href && /^(https?:|mailto:)/i.test(r.href)) return `<w:hyperlink r:id="${rels.add(r.href)}">${inner}</w:hyperlink>`;
      return inner;
    })
    .join("");
}

function para(style: string | null, runs: Run[], rels: Rels, opts: { indent?: number; ltr?: boolean; jc?: string } = {}): string {
  const rtl = !opts.ltr && (hasRtl(runsText(runs)) || !runsText(runs).trim());
  const pPr = [
    style ? `<w:pStyle w:val="${style}"/>` : "",
    rtl ? "<w:bidi/>" : "",
    opts.indent ? `<w:ind w:start="${opts.indent}"/>` : "",
    opts.jc ? `<w:jc w:val="${opts.jc}"/>` : "",
  ].join("");
  return `<w:p><w:pPr>${pPr}</w:pPr>${runsXml(runs, rels, rtl)}</w:p>`;
}

function blockXml(b: Block, rels: Rels): string {
  switch (b.kind) {
    case "heading":
      return para(`Heading${Math.min(Math.max(b.level, 1), 3)}`, b.runs, rels);
    case "para":
      return para(null, b.runs, rels, { jc: "both" });
    case "quote":
      return para("Quote", b.runs, rels, { indent: 567 });
    case "meta":
      return para("Meta", b.runs, rels);
    case "item":
      return para(null, [{ text: b.ordered ? `${b.index}. ` : "• " }, ...b.runs], rels, { indent: 425 * (b.depth + 1) });
    case "code":
      return b.text
        .split("\n")
        .map((line) => para("Code", [{ text: line, code: true }], rels, { ltr: true }))
        .join("");
    case "rule":
      return `<w:p><w:pPr><w:pStyle w:val="Rule"/><w:bidi/></w:pPr></w:p>`;
  }
}

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${FONT}" w:hAnsi="${FONT}" w:cs="${CS_FONT}"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="en-US" w:bidi="he-IL"/></w:rPr></w:rPrDefault>
<w:pPrDefault><w:pPr><w:bidi/><w:spacing w:after="160" w:line="360" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="200"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:bCs/><w:sz w:val="44"/><w:szCs w:val="44"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:bCs/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="100"/><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:b/><w:bCs/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:qFormat/><w:rPr><w:i/><w:iCs/><w:color w:val="5A4A3F"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Meta"><w:name w:val="Meta"/><w:basedOn w:val="Normal"/><w:rPr><w:color w:val="5A4A3F"/><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Code"><w:name w:val="Code"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="0" w:line="260" w:lineRule="auto"/></w:pPr><w:rPr><w:rFonts w:ascii="${CODE_FONT}" w:hAnsi="${CODE_FONT}" w:cs="${CODE_FONT}"/><w:sz w:val="19"/><w:szCs w:val="19"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Rule"><w:name w:val="Rule"/><w:basedOn w:val="Normal"/><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="4" w:space="1" w:color="B08A3E"/></w:pBdr></w:pPr></w:style>
<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="7A1F2B"/><w:u w:val="single"/></w:rPr></w:style>
</w:styles>`;

/** The .docx bytes for a page's Markdown. `meta` lines go under the first heading. */
export function markdownToDocx(markdown: string, info: DocxMeta): Buffer {
  const rels = new Rels();
  const blocks = markdownBlocks(markdown);
  const firstHeading = blocks.findIndex((b) => b.kind === "heading");
  const metaBlocks: Block[] = info.meta.map((m) => ({ kind: "meta", runs: [{ text: m }] }));
  const all = firstHeading >= 0 ? [...blocks.slice(0, firstHeading + 1), ...metaBlocks, ...blocks.slice(firstHeading + 1)] : [...metaBlocks, ...blocks];
  const body = all.map((b) => blockXml(b, rels)).join("");
  const document = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1418" w:right="1418" w:bottom="1418" w:left="1418" w:header="709" w:footer="709" w:gutter="0"/><w:bidi/></w:sectPr></w:body></w:document>`;
  const core = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(info.title)}</dc:title><dc:creator>${esc(info.author)}</dc:creator><dc:language>he-IL</dc:language></cp:coreProperties>`;
  return zip([
    {
      name: "[Content_Types].xml",
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
    },
    {
      name: "_rels/.rels",
      data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
    },
    { name: "word/document.xml", data: document },
    { name: "word/styles.xml", data: STYLES },
    { name: "word/_rels/document.xml.rels", data: rels.xml() },
    { name: "docProps/core.xml", data: core },
  ]);
}
