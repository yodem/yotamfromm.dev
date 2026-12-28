// URL allowlist for rendered Markdown. remark-rehype drops raw HTML, but it does not look at link or image
// destinations, so `[x](javascript:...)` becomes an executable anchor. This rehype plugin keeps only http,
// https, mailto and scheme-less URLs (relative paths, fragments, protocol-relative) in every attribute that
// carries a URL; a refused attribute is removed, so the link text or the alt text stays and nothing runs.
import type { Element, Nodes, Root } from "hast";

const ALLOWED_SCHEMES = new Set(["http", "https", "mailto"]);
const URL_ATTRS = ["href", "src", "cite", "action", "formAction", "poster", "data", "xlinkHref", "srcSet", "background"];

/** True when `value` may be used as a URL attribute: no scheme, or an allowlisted one. */
export function isSafeUrl(value: unknown): boolean {
  if (typeof value !== "string") return false;
  // Browsers drop ASCII tab/newline anywhere in a URL and trim leading C0 controls and spaces, so
  // `java\tscript:` and `  javascript:` both run. Normalise the same way before looking for a scheme.
  // eslint-disable-next-line no-control-regex
  const url = value.replace(/[\u0000- \u007f]/g, "");
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(url);
  return scheme ? ALLOWED_SCHEMES.has(scheme[1].toLowerCase()) : true;
}

function walk(node: Nodes) {
  if (node.type === "element") {
    const el = node as Element;
    for (const attr of URL_ATTRS) {
      if (attr in el.properties && !isSafeUrl(el.properties[attr])) delete el.properties[attr];
    }
  }
  if ("children" in node) for (const child of node.children) walk(child as Nodes);
}

export default function rehypeSafeUrls() {
  return (tree: Root) => walk(tree);
}
