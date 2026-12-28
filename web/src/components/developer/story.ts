import type { Item } from "@/lib/schema";

// A project told as a story: problem -> what I built -> what changed (design doc, Ch.11). The parts come from the
// item's own markdown: `## הבעיה`, `## מה בניתי`, `## מה השתנה` (or, in English, `## The problem`, `## What I built`,
// `## What changed`). Text before the first heading belongs to "built".
// Without a "built" section, "built" is that opening text alone: the page's lede already shows the summary, so it is
// never repeated as a row (r8 D4). A part the item does not have stays
// empty (the page shows it as not written yet); nothing is filled in for Yotam.
export interface Story {
  problem?: string;
  built: string;
  changed?: string;
  /** Bullet links (`- [label](href)`) pulled out of the body: code, guide, live site. */
  links: { label: string; href: string }[];
  /** Any other `##` sections, in order, as markdown. */
  rest: string;
}

const HEAD: Record<string, "problem" | "built" | "changed"> = {
  "הבעיה": "problem",
  "מה בניתי": "built",
  "מה נבנה": "built",
  "מה השתנה": "changed",
  // The English bodies (r12): `## The problem`, `## What I built`, `## What changed`.
  "the problem": "problem",
  "problem": "problem",
  "what i built": "built",
  "what was built": "built",
  "what changed": "changed",
};

const LINK_LINE = /^\s*[-*]\s+\[([^\]]+)\]\(([^)\s]+)\)\s*$/;

export function parseStory(item: Pick<Item, "summary" | "body">): Story {
  const links: Story["links"] = [];
  const kept: string[] = [];
  for (const line of item.body.split("\n")) {
    const m = line.match(LINK_LINE);
    // Only http(s) and site-relative links are lifted out; anything else stays in the markdown (safe-urls filters it).
    if (m && /^(https?:\/\/|\/)/.test(m[2])) links.push({ label: m[1], href: m[2] });
    else kept.push(line);
  }
  const parts: Partial<Record<"problem" | "built" | "changed" | "intro", string>> = {};
  const rest: string[] = [];
  let key: keyof typeof parts | "rest" = "intro";
  let buf: string[] = [];
  const flush = () => {
    const text = buf.join("\n").trim();
    if (text) {
      if (key === "rest") rest.push(text);
      else parts[key] = parts[key] ? `${parts[key]}\n\n${text}` : text;
    }
    buf = [];
  };
  for (const line of kept) {
    const h = line.match(/^##\s+(.+?)\s*$/);
    if (h) {
      flush();
      const k = HEAD[h[1]] ?? HEAD[h[1].toLowerCase()];
      key = k ?? "rest";
      if (!k) buf.push(line);
      continue;
    }
    buf.push(line);
  }
  flush();
  const built = parts.built
    ? [parts.intro, parts.built].filter(Boolean).join("\n\n")
    : (parts.intro ?? "");
  return { problem: parts.problem, built, changed: parts.changed, links, rest: rest.join("\n\n") };
}
