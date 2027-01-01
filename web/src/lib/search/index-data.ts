// Server only: what the two search index files hold. getPublished() is the one source, so a draft, a hidden item or
// the trash can never be in them.
import { remark } from "remark";
import remarkGfm from "remark-gfm";
import { labelNames } from "@/components/labels";
import { createdOf } from "../created";
import { getPublished } from "../items";
import { itemPath } from "../routes";
import { pieceId, type Facts, type MetaFile, type TextFile } from "./engine";

interface Node { type: string; value?: string; url?: string; children?: Node[] }

/** Children of these follow one another with no space; everything else is a block. */
const INLINE_PARENTS = new Set(["paragraph", "heading", "emphasis", "strong", "delete", "link", "linkReference", "tableCell"]);
const URLS = /\b(?:https?:\/\/|mailto:|www\.)[^\s<>()]+/g;

function walk(node: Node): string {
  switch (node.type) {
    case "text":
      return (node.value ?? "").replace(URLS, " ");
    case "code":
    case "inlineCode":
      return node.value ?? ""; // code content stays, without its marks
    case "html": // dropped by the page too; comments live here
    case "break":
    case "thematicBreak":
      return " ";
    case "image":
    case "imageReference":
    case "definition":
    case "footnoteReference":
      return "";
    default:
      return (node.children ?? []).map(walk).join(INLINE_PARENTS.has(node.type) ? "" : " ");
  }
}

/** A Markdown body as the words a reader sees: no markup, link addresses, fence marks or HTML comments. */
export function plainText(markdown: string): string {
  const tree = remark().use(remarkGfm).parse(markdown) as unknown as Node;
  return walk(tree).replace(/\s+/g, " ").trim();
}

export async function searchMeta(): Promise<MetaFile> {
  const [he, en] = await Promise.all([labelNames("he"), labelNames("en")]);
  const pieces = getPublished().map(
    (i): Facts => ({
      mode: i.mode,
      slug: i.slug,
      url: itemPath(i),
      title: i.title,
      summary: i.summary || i.abstract || "",
      tags: i.tags,
      ...(i.series ? { series: { he: he.series(i.series.slug), en: en.series(i.series.slug) } } : {}),
      type: i.type,
      lang: i.lang,
      created: createdOf(i),
      ...(i.createdAt && i.createdApprox ? { approx: true } : {}),
      ...(i.image ? { cover: i.image.src } : {}),
    }),
  );
  return { v: 1, pieces };
}

export function searchText(): TextFile {
  return { v: 1, text: Object.fromEntries(getPublished().map((i) => [pieceId(i), plainText(i.body)])) };
}
