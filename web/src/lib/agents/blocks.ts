// A page's Markdown as a flat list of printable blocks (r6 G27): what the PDF and Word exports lay out. Parsed with
// remark + GFM (already the site's Markdown stack); raw HTML is dropped, images become their alt text, tables become
// one paragraph per row, footnotes are numbered and listed at the end.
import { remark } from "remark";
import remarkGfm from "remark-gfm";

export interface Run {
  text: string;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
  href?: string;
}

export type Block =
  | { kind: "heading"; level: number; runs: Run[] }
  | { kind: "para"; runs: Run[] }
  | { kind: "quote"; runs: Run[] }
  | { kind: "item"; ordered: boolean; index: number; depth: number; runs: Run[] }
  | { kind: "code"; text: string }
  | { kind: "meta"; runs: Run[] }
  | { kind: "rule" };

interface MdNode {
  type: string;
  value?: string;
  depth?: number;
  ordered?: boolean | null;
  start?: number | null;
  url?: string;
  alt?: string | null;
  identifier?: string;
  label?: string | null;
  children?: MdNode[];
}

/** Drops a leading YAML frontmatter block. */
export const stripFrontmatter = (md: string): string => md.replace(/^---\n[\s\S]*?\n---\n?/, "");

export function markdownBlocks(markdown: string): Block[] {
  const tree = remark().use(remarkGfm).parse(stripFrontmatter(markdown)) as unknown as MdNode;
  const out: Block[] = [];
  const notes = new Map<string, number>();
  const noteDefs: { n: number; node: MdNode }[] = [];
  const noteNo = (id: string) => {
    if (!notes.has(id)) notes.set(id, notes.size + 1);
    return notes.get(id)!;
  };

  const inline = (nodes: MdNode[] = [], style: Omit<Run, "text"> = {}): Run[] =>
    nodes.flatMap((n): Run[] => {
      switch (n.type) {
        case "text":
          return [{ text: n.value ?? "", ...style }];
        case "strong":
          return inline(n.children, { ...style, bold: true });
        case "emphasis":
          return inline(n.children, { ...style, italic: true });
        case "delete":
          return inline(n.children, style);
        case "inlineCode":
          return [{ text: n.value ?? "", ...style, code: true }];
        case "link":
          return inline(n.children, { ...style, href: n.url });
        case "image":
          return n.alt ? [{ text: n.alt, ...style }] : [];
        case "break":
          return [{ text: "\n", ...style }];
        case "footnoteReference":
          return [{ text: `[${noteNo(n.identifier ?? "")}]`, ...style }];
        case "html":
          return [];
        default:
          return n.children ? inline(n.children, style) : n.value ? [{ text: n.value, ...style }] : [];
      }
    });

  const walk = (nodes: MdNode[] = [], depth = 0) => {
    for (const n of nodes) {
      switch (n.type) {
        case "heading":
          out.push({ kind: "heading", level: n.depth ?? 2, runs: inline(n.children) });
          break;
        case "paragraph": {
          const runs = inline(n.children);
          if (runs.some((r) => r.text.trim())) out.push({ kind: "para", runs });
          break;
        }
        case "blockquote":
          for (const c of n.children ?? []) {
            if (c.type === "paragraph") out.push({ kind: "quote", runs: inline(c.children) });
            else walk([c], depth);
          }
          break;
        case "list": {
          let index = n.start ?? 1;
          for (const li of n.children ?? []) {
            const [first, ...rest] = li.children ?? [];
            const runs = first?.type === "paragraph" ? inline(first.children) : [];
            out.push({ kind: "item", ordered: Boolean(n.ordered), index: index++, depth, runs });
            walk(first?.type === "paragraph" ? rest : li.children, depth + 1);
          }
          break;
        }
        case "code":
          out.push({ kind: "code", text: n.value ?? "" });
          break;
        case "thematicBreak":
          out.push({ kind: "rule" });
          break;
        case "table":
          for (const row of n.children ?? []) {
            const cells = (row.children ?? []).map((cell) => inline(cell.children).map((r) => r.text).join(""));
            out.push({ kind: "para", runs: [{ text: cells.join(" | ") }] });
          }
          break;
        case "footnoteDefinition":
          noteDefs.push({ n: noteNo(n.identifier ?? ""), node: n });
          break;
        case "html":
          break;
        default:
          if (n.children) walk(n.children, depth);
      }
    }
  };
  walk(tree.children);

  if (noteDefs.length) {
    out.push({ kind: "rule" });
    for (const { n, node } of noteDefs.sort((a, b) => a.n - b.n)) {
      const runs = (node.children ?? []).flatMap((c) => inline(c.children));
      out.push({ kind: "para", runs: [{ text: `[${n}] ` }, ...runs] });
    }
  }
  return out;
}

/** The plain text of some runs. */
export const runsText = (runs: Run[]): string => runs.map((r) => r.text).join("");
