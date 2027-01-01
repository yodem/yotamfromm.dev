// The export routes' core (r6 G27): one public page → Markdown, PDF or Word bytes with the right MIME type and a
// safe download name. Only pages that resolvePage() knows (public routes, published content) can be exported.
import { localeOfMode } from "@/i18n/routing";
import { siteName } from "../site";
import { agentsCopy } from "./copy";
import { DOCX_TYPE, markdownToDocx } from "./docx";
import { absolute, printedDate, resolvePage, type PageDoc } from "./markdown";
import { PDF_TYPE, markdownToPdf } from "./pdf";
import { MARKDOWN_TYPE } from "./respond";
import type { ExportFormat } from "./twin";

export const EXPORT_TYPES: Record<ExportFormat, string> = { md: MARKDOWN_TYPE, pdf: PDF_TYPE, docx: DOCX_TYPE };

/** "/philosopher/posts/x/" from a query value; null for anything that is not a clean site path. */
export function cleanPagePath(raw: string | null): string | null {
  if (!raw || raw.length > 600 || !raw.startsWith("/") || raw.startsWith("//") || /[\\\0?#]/.test(raw)) return null;
  if (raw.split("/").some((p) => p === "." || p === "..")) return null;
  return raw.endsWith("/") ? raw : `${raw}/`;
}

/** An ASCII file name (the page's last segment) plus the UTF-8 title for clients that read filename*. */
export function contentDisposition(doc: PageDoc, ext: string, inline = false): string {
  const last = doc.path.split("/").filter(Boolean).pop() ?? "index";
  const ascii = (/^[A-Za-z0-9._-]+$/.test(last) ? last : "yotam-fromm").slice(0, 80);
  const title = doc.title.replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || ascii;
  return `${inline ? "inline" : "attachment"}; filename="${ascii}.${ext}"; filename*=UTF-8''${encodeURIComponent(`${title}.${ext}`)}`;
}

const docLocale = (doc: PageDoc) => localeOfMode(doc.path.startsWith("/developer/") ? "developer" : undefined);

export function metaLines(doc: PageDoc): string[] {
  const C = agentsCopy(docLocale(doc)).meta;
  const lines: string[] = [];
  if (doc.item) {
    lines.push(`${C.author} · ${C.published} ${printedDate(doc.item)}${doc.item.updatedAt ? ` · ${C.updated} ${doc.item.updatedAt}` : ""}`);
  }
  lines.push(absolute(doc.path));
  return lines;
}

export interface ExportResult {
  doc: PageDoc;
  body: Uint8Array | string;
  type: string;
}

export function exportPage(format: ExportFormat, pagePath: string): ExportResult | null {
  const doc = resolvePage(pagePath);
  if (!doc) return null;
  if (format === "md") return { doc, body: doc.markdown, type: EXPORT_TYPES.md };
  const loc = docLocale(doc);
  const info = { title: doc.title, author: agentsCopy(loc).meta.author, meta: metaLines(doc), lang: doc.item?.lang ?? loc };
  if (format === "pdf") {
    return { doc, body: markdownToPdf(doc.markdown, { ...info, footer: `${siteName(loc)} · ${absolute(doc.path)}` }), type: EXPORT_TYPES.pdf };
  }
  return { doc, body: markdownToDocx(doc.markdown, info), type: EXPORT_TYPES.docx };
}
