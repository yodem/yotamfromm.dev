// The agent twins of one public page (r8 G3), pure and client-safe. Every page has a Markdown twin ("<page>.md") and a
// plain-text twin ("<page>.txt"); the Word download exists only under the route prefixes listed here (Yotam, r8:
// philosopher items only). Adding a prefix to DOCX_PREFIXES is the whole change; nothing else names a mode.
import { exportUrl, markdownPath, textPath } from "./twin";

/** Route prefixes whose pages offer "download as Word". Everything else answers 404 on the docx export. */
export const DOCX_PREFIXES: readonly string[] = ["/philosopher/"];

/** Whether a page path (any trailing-slash spelling) may be downloaded as Word. */
export function docxAllowed(pathname: string): boolean {
  const p = pathname.split(/[?#]/)[0] || "/";
  const withSlash = p.endsWith("/") ? p : `${p}/`;
  return DOCX_PREFIXES.some((prefix) => withSlash.startsWith(prefix));
}

export interface PageTwins {
  md: string;
  txt: string;
  docx?: string;
}

export function pageTwins(pathname: string): PageTwins {
  const out: PageTwins = { md: markdownPath(pathname), txt: textPath(pathname) };
  if (docxAllowed(pathname)) {
    const clean = pathname.split(/[?#]/)[0] || "/";
    out.docx = exportUrl("docx", clean.endsWith("/") ? clean : `${clean}/`);
  }
  return out;
}
