// The plain-text twin of a public page (r8 G3, R-TE-11): "<page>.txt". A small header (title, URL, updated date, the
// agent map) then the page as readable text. Links keep their target in parentheses so an agent can navigate from the
// text alone; all words of the Markdown body survive (the check wants >= 95% of the visible words).
import { localeOfMode } from "@/i18n/routing";
import { agentsCopy } from "./copy";
import { absolute, type PageDoc } from "./markdown";
import { markdownPath } from "./twin";

/** Markdown → plain text. Keeps words and link targets, drops syntax characters. */
export function markdownToText(md: string): string {
  let s = md.replace(/\r\n?/g, "\n");
  s = s.replace(/^---\n[\s\S]*?\n---\n/, ""); // frontmatter
  s = s.replace(/^```[^\n]*\n?/gm, ""); // fence lines (the code stays)
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g, (_m, alt, url) => (alt ? `${alt} (${url})` : url));
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)[^)]*\)/g, (_m, text, url) => (text === url ? url : `${text} (${url})`));
  s = s.replace(/^ {0,3}#{1,6}[ \t]+(.*?)[ \t]*#*[ \t]*$/gm, "$1");
  s = s.replace(/^ {0,3}>[ \t]?/gm, "");
  s = s.replace(/(\*\*|__)(.+?)\1/g, "$2").replace(/(^|[\s(])[*_]([^*_\n]+)[*_](?=[\s).,;:!?]|$)/g, "$1$2");
  s = s.replace(/\\([\\[\]()*_`#>])/g, "$1");
  s = s.replace(/\n{3,}/g, "\n\n");
  return s.trim();
}

/** The whole .txt document for one page. */
export function textTwin(doc: PageDoc): string {
  const C = agentsCopy(localeOfMode(doc.path.startsWith("/developer/") ? "developer" : undefined));
  const header = [
    doc.title,
    "=".repeat(Math.min(Math.max(doc.title.length, 3), 72)),
    `${C.txt.url}: ${absolute(doc.path)}`,
    ...(doc.updated ? [`${C.txt.updated}: ${doc.updated}`] : []),
    `${C.txt.markdown}: ${absolute(markdownPath(doc.path))}`,
    `${C.txt.llms}: ${absolute("/llms.txt")}`,
  ];
  return `${header.join("\n")}\n\n${markdownToText(doc.markdown.replace(/^(---\n[\s\S]*?\n---\n+)?# [^\n]*\n+/, "$1"))}\n`;
}
