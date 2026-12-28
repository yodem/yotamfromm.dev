// What the short browser set makes out of the content. The specs take it from here, and so does check-short-set.mjs,
// which works out from the same content, in the same run, how many tests there have to be.
import { togetherPosts, developerProjects, developerWriting, philosopherArticles, philosopherPosts } from "../../src/lib/content";
import { getPublished } from "../../src/lib/items";
import { readingMinutes } from "../../src/lib/paths";
import { joinPromptLines } from "../../src/components/developer/read/shape";
import { itemPath, publicRoutes } from "../../src/lib/routes";
import type { Item } from "../../src/lib/schema";

// matrix.spec.ts
const first = (label: string, items: { mode: "developer" | "together" | "philosopher"; type: "post" | "article" | "study" | "project"; slug: string }[]): [string, string][] =>
  items.length ? [[label, itemPath(items[0])]] : [];
export const PAGES: [string, string][] = [
  ["home", "/"],
  ["developer home", "/developer/"],
  ["developer blog", "/developer/blog/"],
  ...first("developer post", developerWriting()),
  ...first("project", developerProjects()),
  ["cv", "/developer/cv/"],
  ["together home", "/together/"],
  ...first("together post", togetherPosts()),
  ["philosopher home", "/philosopher/"],
  ["philosopher blog", "/philosopher/blog/"],
  ...first("philosopher post", philosopherPosts()),
  ["articles", "/philosopher/articles/"],
  ...first("article", philosopherArticles()),
  ["about", "/about/"],
  ["contact", "/contact/"],
  ["privacy", "/privacy/"],
];
export const THEMES = ["light", "dark"] as const;

// no-js.spec.ts. One item of every kind that is published: project, developer post, together post, philosopher post/article.
export const kinds: { label: string; pick: (i: Item) => boolean }[] = [
  { label: "project", pick: (i) => i.mode === "developer" && i.type === "project" },
  { label: "developer post", pick: (i) => i.mode === "developer" && i.type === "post" },
  { label: "together post", pick: (i) => i.mode === "together" },
  { label: "philosopher post", pick: (i) => i.mode === "philosopher" && i.type !== "article" },
  { label: "philosopher article", pick: (i) => i.mode === "philosopher" && i.type === "article" },
];

// developer-reading.spec.ts and smoke.spec.ts: named pages. A test or a route is made only while its item is published,
// so unpublishing one does not turn these red.
const published = (paths: string[]) => paths.filter((p) => publicRoutes().includes(p));
export const widePages = published(["/developer/blog/hidden-tests-trial/", "/developer/projects/orchestration/"]);
export const chipPages = published(["/developer/projects/agentic-label-engineering/"]);
export const navProjects = published(["/developer/projects/academic-writer/"]);
export const wideTests = [1280, 1440].flatMap((width) =>
  widePages.map((path) => ({ path, width, title: `${path} at ${width}: the article reaches the sidebar (gap <= 3rem) and the text fills the column` })),
);
export const chipTests = ([[390, 844], [1280, 900]] as const).flatMap(([width, height]) =>
  (["light", "dark"] as const).flatMap((scheme) =>
    chipPages.map((path) => ({ path, width, height, scheme, title: `${path.split("/").at(-2)} at ${width} (${scheme}): the chip row ends above the title` })),
  ),
);
// developer-reading.spec.ts: the first published item of its kind, in the order the site lists them.
/** The text of every ```prompt fence in a markdown body, in order, as remark renders it (with its final newline). */
export function promptFences(body: string): string[] {
  const out: string[] = [];
  const lines = body.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(`{3,})prompt\s*$/);
    if (!m) continue;
    const buf: string[] = [];
    for (i++; i < lines.length && lines[i].trim() !== m[1]; i++) buf.push(lines[i]);
    out.push(buf.length ? `${buf.join("\n")}\n` : "");
  }
  return out;
}
/** The read time the page would show if code blocks counted too. */
const allWordsMinutes = (body: string) => Math.max(1, Math.round(body.split(/\s+/).filter(Boolean).length / 200));
const codePost = developerWriting().find((i) => readingMinutes(i.body) < allWordsMinutes(i.body));
const promptPost = developerWriting().find((i) => promptFences(i.body).some((s) => joinPromptLines(s) !== s));
export const readTimePosts = codePost ? [codePost] : [];
export const promptPosts = promptPost ? [promptPost] : [];

/** The titles of developer-reading's tests, made only while their page is published: the judge of the short set counts them. */
// The two plain titles stand in the spec as literals too (the test-integrity gate reads them there).
export const namedTitles = [
  ...[...wideTests, ...chipTests].map((t) => t.title),
  ...readTimePosts.map(() => "the read time counts prose only, not the code blocks"),
  ...promptPosts.map(() => "a prompt shows its lines joined, and Copy copies the source text exactly"),
];

// reading-wide.spec.ts
// The three-column check needs chapters (the contents) and footnotes (the side column); not every piece has both.
export const noted = [...philosopherArticles(), ...philosopherPosts()].find((i) => /^## /m.test(i.body) && /^\[\^[^\]]+\]:/m.test(i.body));

/** How many tests are made from the content: one per public route (smoke), one per page and
 * theme (matrix), and developer-reading's own list. */
export function contentCounts() {
  const matrix = THEMES.length * (PAGES.length + PAGES.filter(([n]) => n.endsWith("home")).length);
  return { bare: publicRoutes().length + namedTitles.length, phone: matrix, desktop: matrix, stub: 0 };
}

/** The skips that are right for this content: there is nothing published for the test to open. */
export function contentSkips(): string[] {
  const published = getPublished();
  return [
    ...kinds.filter((k) => !published.some(k.pick)).map((k) => `no published ${k.label}`),
    ...(noted ? [] : ["no philosopher piece with chapters and footnotes published"]),
  ];
}
