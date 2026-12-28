// Article body (Markdown) -> the paper layout of DESIGN.md section 5: numbered sections, footnote references as
// small numbers in the text, and each footnote returned beside the block that cites it (a side note on desktop,
// right after the block on a phone). Build time only.
import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";
import type { Root, RootContent } from "mdast";
import rehypeSafeUrls from "./safe-urls";

export interface PaperNote {
  n: number;
  html: string;
}
export interface PaperBlock {
  html: string;
  notes: PaperNote[];
}
export interface PaperSection {
  number: number;
  title: string;
  blocks: PaperBlock[];
}
export interface Paper {
  intro: PaperBlock[];
  sections: PaperSection[];
}

type Node = RootContent & { children?: Node[]; identifier?: string; depth?: number };

// Same URL allowlist as renderMarkdown (http, https, mailto, relative, fragment) for the body and the footnotes.
const toHtml = remark().use(remarkGfm).use(remarkRehype).use(rehypeSafeUrls).use(rehypeStringify);

async function render(children: Node[]): Promise<string> {
  const tree = { type: "root", children } as Root;
  return String(toHtml.stringify(await toHtml.run(tree) as never));
}

function text(node: Node): string {
  if ("value" in node && typeof node.value === "string") return node.value;
  return (node.children ?? []).map(text).join("");
}

function collectRefs(node: Node, out: Node[]) {
  if (node.type === "footnoteReference") out.push(node);
  for (const c of node.children ?? []) collectRefs(c, out);
}

const stripP = (html: string) => html.trim().replace(/^<p>([\s\S]*)<\/p>$/, "$1");

export async function parsePaper(body: string, noteLabel: string): Promise<Paper> {
  const root = remark().use(remarkGfm).parse(body) as Root;
  const defs = new Map<string, Node[]>();
  const content: Node[] = [];
  for (const n of root.children as Node[]) {
    if (n.type === "footnoteDefinition") defs.set(n.identifier ?? "", n.children ?? []);
    else content.push(n);
  }

  let counter = 0;
  async function block(nodes: Node[]): Promise<PaperBlock> {
    const refs: Node[] = [];
    nodes.forEach((n) => collectRefs(n, refs));
    const notes: PaperNote[] = [];
    for (const r of refs) {
      counter += 1;
      const n = counter;
      const def = defs.get(r.identifier ?? "");
      if (def) notes.push({ n, html: stripP(await render(def)) });
      Object.assign(r, {
        type: "noteRef",
        data: {
          hName: "sup",
          hProperties: { className: ["note-ref"] },
          hChildren: [
            {
              type: "element",
              tagName: "a",
              properties: { href: `#note-${n}`, id: `ref-${n}`, ariaLabel: `${noteLabel} ${n}` },
              children: [{ type: "text", value: String(n) }],
            },
          ],
        },
      });
    }
    return { html: await render(nodes), notes };
  }

  // Split first, then number the notes in reading order: the lead-in, then each section.
  const pre: Node[] = [];
  const groups: { title: string; nodes: Node[] }[] = [];
  for (const n of content) {
    if (n.type === "heading" && n.depth === 2) {
      groups.push({ title: text(n).replace(/^\s*\d+[.)]\s*/, "").trim(), nodes: [] });
    } else if (groups.length) groups[groups.length - 1].nodes.push(n);
    else pre.push(n);
  }
  const intro: PaperBlock[] = [];
  for (const n of pre) intro.push(await block([n]));
  const sections: PaperSection[] = [];
  for (const g of groups) {
    const blocks: PaperBlock[] = [];
    for (const n of g.nodes) blocks.push(await block([n]));
    sections.push({ number: sections.length + 1, title: g.title, blocks });
  }
  return { intro, sections };
}
