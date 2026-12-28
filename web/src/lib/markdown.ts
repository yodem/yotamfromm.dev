import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";
import rehypeSafeUrls from "./safe-urls";
import rehypeMedia from "./rehype-media";
import type { Element, Nodes, Root } from "hast";
import type { Lang } from "./content";

// A code block scrolls sideways in its own box on a narrow screen (pre is overflow-x: auto), so it takes keyboard focus:
// a scroll box nobody can focus is unreachable without a mouse (axe scrollable-region-focusable).
function walkPre(node: Nodes) {
  if (node.type === "element" && (node as Element).tagName === "pre") (node as Element).properties.tabIndex = 0;
  if ("children" in node) for (const child of node.children) walkPre(child as Nodes);
}
export function rehypeFocusablePre() {
  return (tree: Root) => walkPre(tree);
}

// An English body (the developer section) can quote Hebrew: every block takes its own direction from its first strong
// letter (dir="auto"), so a Hebrew paragraph, list or quote reads right to left inside an English left-to-right
// page, and an English one stays left to right. A list takes its direction as a whole (on the <ul>/<ol>, not the <li>:
// the bullet and the list's indent must sit on the same side). Inline Hebrew runs inside an English line are left to the
// bidi algorithm.
const AUTO_DIR = new Set(["p", "ul", "ol", "blockquote", "h1", "h2", "h3", "h4", "h5", "h6", "td", "th", "dt", "dd", "figcaption"]);
function walkDir(node: Nodes) {
  if (node.type === "element" && AUTO_DIR.has((node as Element).tagName)) (node as Element).properties.dir = "auto";
  if ("children" in node) for (const child of node.children) walkDir(child as Nodes);
}
export function rehypeAutoDir() {
  return (tree: Root) => walkDir(tree);
}

// Markdown -> HTML. Raw HTML in content is dropped (remark-rehype default); every href / src passes the URL
// allowlist (http, https, mailto, relative, fragment), so `[x](javascript:...)` cannot become a live link.
export async function renderMarkdown(body: string, lang: Lang = "en"): Promise<string> {
  const file = await remark()
    .use(remarkGfm)
    .use(remarkRehype, {
      footnoteLabel: lang === "he" ? "הערות שוליים" : "Footnotes",
      footnoteBackLabel: lang === "he" ? "חזרה לטקסט" : "Back to content",
    })
    .use(rehypeSafeUrls)
    .use(rehypeMedia)
    .use(rehypeFocusablePre)
    .use(lang === "en" ? rehypeAutoDir : () => undefined)
    .use(rehypeStringify)
    .process(body);
  return String(file);
}
