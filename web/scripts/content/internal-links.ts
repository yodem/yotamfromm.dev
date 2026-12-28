// Links from one item to another site item that is not published. A published item must never link to a draft
// (it 404s for readers; Yotam, 2026-11-27). Used by publish-check (pipeline.mjs) and by
// tests/unit/internal-links-published.test.ts, so both guards read links the same way.
// No sibling imports: Node type stripping cannot resolve them at runtime (see cite-pass.ts).
import { remark } from "remark";
import remarkGfm from "remark-gfm";

type Node = { type: string; url?: string; identifier?: string; children?: Node[] };

export const SITE_HOSTS = ["yotamfromm.dev", "www.yotamfromm.dev"];

/** Mirrors itemPath() in src/lib/routes.ts. */
export function itemPathOf(mode: string, type: string, slug: string): string {
  if (mode === "developer") return type === "project" ? `/developer/projects/${slug}/` : `/developer/blog/${slug}/`;
  if (mode === "together") return `/together/posts/${slug}/`;
  return type === "article" ? `/philosopher/articles/${slug}/` : `/philosopher/posts/${slug}/`;
}

/**
 * Link destinations as the site renders them: parsed with remark + remark-gfm, the same pair as
 * src/lib/markdown.ts, so code, autolinks, titles and references follow the real grammar. Raw HTML is
 * dropped by the renderer, so it is not a link here either.
 */
export function linkDestinations(body: string): string[] {
  const tree = remark().use(remarkGfm).parse(body) as unknown as Node;
  const out: string[] = [];
  const used = new Set<string>();
  const defs = new Map<string, string>();
  const walk = (n: Node): void => {
    if (n.type === "link" && typeof n.url === "string") out.push(n.url);
    if (n.type === "linkReference" && n.identifier) used.add(n.identifier);
    // CommonMark: the first definition of a label wins.
    if (n.type === "definition" && n.identifier && typeof n.url === "string" && !defs.has(n.identifier)) defs.set(n.identifier, n.url);
    for (const c of n.children ?? []) walk(c);
  };
  walk(tree);
  for (const id of used) if (defs.has(id)) out.push(defs.get(id) as string);
  return out;
}

/** The site path a destination points to, resolved against the item's own page; undefined for other sites. */
export function sitePath(dest: string, fromPath: string): string | undefined {
  let url: URL;
  try {
    url = new URL(dest, `https://yotamfromm.dev${fromPath}`);
  } catch {
    return undefined;
  }
  if (!SITE_HOSTS.includes(url.hostname)) return undefined;
  let p = url.pathname;
  try {
    p = decodeURIComponent(p);
  } catch {
    // A malformed escape renders as written; compare the raw path.
  }
  return p.endsWith("/") ? p : `${p}/`;
}

/** Site item paths this body links to whose item exists and is not published. */
export function unpublishedLinks(body: string, fromPath: string, statusByPath: Map<string, string | undefined>): string[] {
  const bad = new Set<string>();
  for (const d of linkDestinations(body)) {
    const p = sitePath(d, fromPath);
    if (p && p !== fromPath && statusByPath.has(p) && statusByPath.get(p) !== "published") bad.add(p);
  }
  return [...bad];
}
