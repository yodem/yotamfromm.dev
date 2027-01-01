// The agent-readable site (r6 G26): every public page as Markdown, /llms.txt and /llms-full.txt.
// DRAFT RULE: everything here comes from getPublished() and publicRoutes() only, never from lib/content.ts (whose
// lists include drafts in the local preview). A path that is not a public route resolves to null (a 404), which is
// both the draft guard and the path guard for the twins and the export routes.
import fs from "node:fs";
import path from "node:path";
import { copyOf } from "@/i18n/he";
import labels from "../../../content/labels.json";
import { localeOfMode, type Locale } from "@/i18n/routing";
import { loadHowComponents, type HowComponent } from "../../components/developer/how-i-work/components";
import { loadHowIWork } from "../../components/developer/howIWork";
import { getPage } from "../content";
import { publishedReader } from "../created";
import { itemModified } from "../seo/routes";
import { developerSeriesParts } from "./dev-series";
import { getPublished } from "../items";
import { categoryPath, howComponentPath, itemPath, modeTagPath, publicRoutes, seriesPath, tagPath } from "../routes";
import type { Item, Mode } from "../schema";
import { sampleLabel, siteName, siteUrl } from "../site";
import { AGENTS_COPY as C_HE, agentsCopy } from "./copy";
import { markdownPath, textPath } from "./twin";

export interface PageDoc {
  /** The page path ("/philosopher/posts/x/"). */
  path: string;
  title: string;
  /** One line for llms.txt. */
  description: string;
  markdown: string;
  /** The item behind the page, when it is an item page. */
  item?: Item;
  /** Last-modified date (YYYY-MM-DD): the item's, or the newest item on a list page. Absent on pages without one. */
  updated?: string;
}

type Msg = Record<string, unknown>;
// r12: the developer section is English: its pages' twins, its llms.txt entries and its exports read messages/en.json
// (`lang: en`), everything else messages/he.json. `loc` is the language of one page.
const msg = (ns: string, key: string, loc: Locale = "he"): string => {
  const M = copyOf(loc) as unknown as Msg;
  const v = key.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Msg)[k] : undefined), M[ns]);
  return typeof v === "string" ? v : "";
};
// Category and series names come only from content/labels.json (the same source as components/labels.ts).
type LabelTable = Record<string, { he: string; en?: string }>;
const labelOf = (table: LabelTable, slug: string, loc: Locale): string => {
  const e = table[slug];
  return (e && (loc === "en" ? e.en : e.he)) || slug;
};
const categoryName = (slug: string, loc: Locale = "he") => labelOf(labels.categories as LabelTable, slug, loc);
const seriesName = (slug: string, loc: Locale = "he") => labelOf(labels.series as LabelTable, slug, loc);
/** The language of a public page, from its path: /developer/... is English, everything else Hebrew. */
const locOfPath = (p: string): Locale => localeOfMode(p.startsWith("/developer/") ? "developer" : undefined);

export const absolute = (p: string): string => `${siteUrl()}${p}`;
export const absoluteMd = (pagePath: string): string => absolute(markdownPath(pagePath));
export const absoluteTxt = (pagePath: string): string => absolute(textPath(pagePath));
/** r8 G3: every listed page names both twins; the .txt link follows the description. */
const txtLink = (pagePath: string, loc: Locale = locOfPath(pagePath), contentLang: Locale = loc): string =>
  ` · [${agentsCopy(loc).llms.txtLabel}](${absoluteTxt(pagePath)})${contentLang === "en" ? " · lang: en" : ""}`;

/** Markdown-safe text inside [link text]: brackets escaped, no line breaks. */
const linkText = (s: string) => s.replace(/\s+/g, " ").replace(/([\\[\]])/g, "\\$1").trim();
const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();
const yamlStr = (s: string) => JSON.stringify(s);

const isWriting = (i: Item) => i.type !== "project";

function itemLine(i: Item): string {
  return `- [${linkText(i.title)}](${absoluteMd(itemPath(i))}): ${oneLine(itemDescription(i))}${txtLink(itemPath(i), localeOfMode(i.mode), i.lang)}`;
}

/** The publication date a twin prints: month only (YYYY-MM) when it is the item's estimated creation day. */
export const printedDate = (i: Item): string => publishedReader(i).dateTime;

export function itemDescription(i: Item): string {
  const s = oneLine(i.summary || i.abstract || "");
  return s || `${agentsCopy(localeOfMode(i.mode)).types[i.type]}, ${printedDate(i)}`;
}

/** The public cover URL, only when the file is really published under public/ (never a staged cover). */
function publicCover(i: Item): string | null {
  const src = i.image?.src;
  if (!src || !src.startsWith("/media/")) return null;
  const file = path.join(process.cwd(), "public", src);
  return fs.existsSync(file) ? absolute(src) : null;
}

/** One item: the frontmatter essentials (title, mode, type, date, URL, category, series), then the clean body. */
export function itemMarkdown(i: Item): string {
  const loc = localeOfMode(i.mode);
  const C = agentsCopy(loc);
  const url = absolute(itemPath(i));
  const fm = [
    `title: ${yamlStr(i.title)}`,
    `author: ${yamlStr(C.meta.author)}`,
    `mode: ${i.mode}`,
    `type: ${i.type}`,
    `date: ${printedDate(i)}`,
    ...(i.updatedAt ? [`updated: ${i.updatedAt}`] : []),
    `url: ${url}`,
    `category: ${yamlStr(categoryName(i.category, loc))}`,
    ...(i.series ? [`series: ${yamlStr(seriesName(i.series.slug, loc))}`, `series_order: ${i.series.order}`] : []),
    ...(i.tags.length ? [`tags: [${i.tags.map(yamlStr).join(", ")}]`] : []),
    `lang: ${i.lang}`, // the item's own language; the chrome (labels, category) keeps the mode's locale
  ];
  const cover = publicCover(i);
  const parts = [
    `---\n${fm.join("\n")}\n---`,
    `# ${oneLine(i.title)}`,
    ...(i.sample ? [`> ${sampleLabel(loc)}`] : []),
    ...(i.summary ? [`> ${oneLine(i.summary)}`] : []),
    ...(cover && i.image ? [`![${linkText(i.image.alt)}](${cover})`] : []),
    ...(i.abstract ? [`## ${C.meta.abstract}\n\n${i.abstract.trim()}`] : []),
    i.body.trim(),
  ];
  return `${parts.filter(Boolean).join("\n\n")}\n`;
}

/**
 * A list page. `items` null = not a list (search, contact, the CV): the description and the HTML link only. The
 * "nothing published" line appears only on a real list with no items and no other links.
 */
function listPage(p: string, title: string, description: string, items: Item[] | null, extra: string[] = []): PageDoc {
  const C = agentsCopy(locOfPath(p));
  const lines = (items ?? []).map(itemLine);
  const body = [
    `# ${title}`,
    description ? `> ${description}` : "",
    ...extra,
    lines.length ? lines.join("\n") : items && extra.length === 0 ? C.lines.empty : "",
    `${C.lines.htmlPage}: ${absolute(p)}`,
  ].filter(Boolean);
  const updated = (items ?? []).map(itemModified).filter(Boolean).sort().pop();
  return { path: p, title, description, markdown: `${body.join("\n\n")}\n`, ...(updated ? { updated } : {}) };
}

function linksBlock(heading: string, pages: { path: string; title: string; description: string }[]): string {
  if (pages.length === 0) return "";
  return `## ${heading}\n\n${pages.map((x) => `- [${linkText(x.title)}](${absoluteMd(x.path)}): ${oneLine(x.description)}${txtLink(x.path)}`).join("\n")}`;
}

/** Everything the resolver needs, read once per request. */
interface Ctx {
  published: Item[];
  routes: Set<string>;
}

/** Tag paths are percent-encoded, while a request path may arrive decoded: both sides compare decoded. */
const decoded = (p: string): string => {
  try {
    return decodeURIComponent(p);
  } catch {
    return p;
  }
};

const ctx = (): Ctx => ({ published: getPublished(), routes: new Set(publicRoutes().map(decoded)) });

const C_EN = agentsCopy("en");
const MODE_TITLE: Record<Mode, string> = { developer: C_EN.pages.developer, together: C_HE.pages.together, philosopher: C_HE.pages.philosopher };
const modeDescription = (m: Mode) => msg(m, "metaDescription", localeOfMode(m));

function seriesOf(c: Ctx, m: Mode): string[] {
  return [...new Set(c.published.filter((i) => i.mode === m).flatMap((i) => (i.series ? [i.series.slug] : [])))];
}

function seriesItems(c: Ctx, m: Mode, s: string): Item[] {
  return c.published
    .filter((i) => i.mode === m && i.series?.slug === s)
    .sort((a, b) => (a.series?.order ?? 0) - (b.series?.order ?? 0) || a.slug.localeCompare(b.slug));
}

/** The index pages of a mode, for its home and llms.txt (only routes that exist). */
function modeIndexes(c: Ctx, m: Mode): { path: string; title: string; description: string }[] {
  const loc = localeOfMode(m);
  const C = agentsCopy(loc);
  const all: { path: string; title: string; description: string }[] =
    m === "developer"
      ? [
          { path: "/developer/blog/", title: C.pages.developerWriting, description: msg("writing", "intro", loc) },
          { path: "/developer/projects/", title: C.pages.developerProjects, description: msg("developer", "projectsIndex.lead", loc) },
          { path: "/developer/cv/", title: C.pages.developerCv, description: C.lines.cv },
          { path: "/developer/how-i-work/", title: msg("developer", "how.title", loc), description: msg("developer", "how.pageLead", loc) },
        ]
      : m === "together"
        ? [
            { path: "/together/posts/", title: C.pages.togetherPosts, description: C.lines.blog },
            { path: "/together/series/", title: C.pages.togetherSeries, description: C.lines.seriesIndex },
          ]
        : [
            { path: "/philosopher/blog/", title: C.pages.philosopherBlog, description: C.lines.blog },
            { path: "/philosopher/articles/", title: C.pages.philosopherArticles, description: msg("articles", "intro", loc) },
            { path: "/philosopher/series/", title: C.pages.philosopherSeries, description: C.lines.seriesIndex },
          ];
  const labels = [
    ...(m === "developer" ? loadHowComponents().map((x) => ({ path: howComponentPath(x.slug), title: x.title, description: x.summary })) : []),
    ...seriesOf(c, m).flatMap((s) => {
      const p = seriesPath(m, s);
      return p ? [{ path: p, title: seriesName(s, loc), description: C.lines.series }] : [];
    }),
    ...(m === "philosopher"
      ? [...new Set(c.published.filter((i) => i.mode === m).map((i) => i.category))].map((cat) => ({
          path: categoryPath(m, cat)!,
          title: categoryName(cat, loc),
          description: C.lines.category,
        }))
      : []),
  ];
  return [...all, ...labels].filter((x) => c.routes.has(x.path)).map((x) => ({ ...x, description: x.description || x.title }));
}

const SITE_NAME = siteName("he");
const C = C_HE;
const MODES_ORDER: Mode[] = ["developer", "together", "philosopher"];

const seriesTitle = (m: Mode, slug: string): string =>
  m === "developer" ? msg("agents", "devSeries.pageTitle", "en").replace("{name}", seriesName(slug, "en")) || seriesName(slug, "en") : seriesName(slug);

/** One "How I work" component: its practices (the practice, why, examples) and the date of the notes it comes from. The tools
 * component lists the generated tools instead. */
function howComponentDoc(p: string, x: HowComponent): PageDoc {
  const sections =
    x.kind === "tools"
      ? loadHowIWork().groups.map((g) => `## ${oneLine(g.title)}\n\n${g.items.map((i) => `- ${oneLine(i.title)}: ${oneLine(i.how)}`).join("\n")}`)
      : x.practices.map((pr) => {
          const ex = pr.examples.length ? `\n\n${pr.examples.map((e) => `- ${oneLine(e)}`).join("\n")}` : "";
          return `## ${oneLine(pr.title)}\n\n${oneLine(pr.why)}${ex}`;
        });
  const source = x.source ? [`${msg("howIWork", "sourceNote", "en").replace("{date}", () => x.source!.date)}`] : [];
  // the page's Markdown body (content/how-i-work/<slug>.md) comes first, in full, then the practices and the source
  return listPage(p, x.title, x.summary, null, [...(x.body ? [x.body.trim()] : []), ...sections, ...source]);
}

function resolveWith(c: Ctx, rawPath: string): PageDoc | null {
  const p = decoded(rawPath);
  if (!c.routes.has(p)) return null;
  const loc = locOfPath(p);
  const C = agentsCopy(loc);
  const t = (ns: string, key: string) => msg(ns, key, loc);
  const item = c.published.find((i) => itemPath(i) === p);
  if (item) return { path: p, title: item.title, description: itemDescription(item), markdown: itemMarkdown(item), item, updated: itemModified(item) };

  const byMode = (m: Mode) => c.published.filter((i) => i.mode === m);
  switch (p) {
    case "/": {
      const body = [
        `# ${siteName(loc)}`,
        `> ${t("home", "metaDescription")}`,
        C.llms.twinsNote,
        ...MODES_ORDER.map((m) =>
          linksBlock(MODE_TITLE[m], [{ path: `/${m}/`, title: MODE_TITLE[m], description: modeDescription(m) }, ...modeIndexes(c, m)]),
        ),
        linksBlock(C.llms.sitePages, sitePages(c)),
        `${C.lines.htmlPage}: ${absolute("/")}`,
      ].filter(Boolean);
      return { path: p, title: siteName(loc), description: t("home", "metaDescription"), markdown: `${body.join("\n\n")}\n` };
    }
    case "/developer/":
    case "/together/":
    case "/philosopher/": {
      const m = p.slice(1, -1) as Mode;
      return listPage(p, MODE_TITLE[m], modeDescription(m), byMode(m), [linksBlock(MODE_TITLE[m], modeIndexes(c, m))].filter(Boolean));
    }
    case "/developer/blog/":
      return listPage(p, C.pages.developerWriting, t("writing", "intro"), byMode("developer").filter(isWriting));
    case "/developer/projects/":
      return listPage(p, C.pages.developerProjects, t("developer", "projectsIndex.lead"), byMode("developer").filter((i) => i.type === "project"));
    case "/developer/cv/":
      return listPage(p, C.pages.developerCv, C.lines.cv, null);
    case "/developer/how-i-work/": {
      const d = loadHowIWork();
      const tools = d.groups.map(
        (g) => `## ${oneLine(g.title)}\n\n${g.items.map((i) => `- ${oneLine(i.title)}: ${oneLine(i.how)}`).join("\n")}`,
      );
      const principles = d.principles.length
        ? [`## ${t("developer", "how.principlesTitle")}\n\n${d.principles.map((x) => `- ${oneLine(x.title)}: ${oneLine(x.text)}`).join("\n")}`]
        : [];
      const parts = loadHowComponents().map((x) => ({ path: howComponentPath(x.slug), title: x.title, description: x.summary }));
      return listPage(p, t("developer", "how.title"), t("developer", "how.pageLead"), null, [
        ...(parts.length ? [linksBlock(t("howIWork", "cardsTitle") || t("developer", "how.title"), parts)] : []),
        ...principles,
        ...tools,
      ]);
    }
    case "/together/posts/":
      return listPage(p, C.pages.togetherPosts, C.lines.blog, byMode("together").filter(isWriting));
    case "/philosopher/blog/":
      return listPage(p, C.pages.philosopherBlog, C.lines.blog, byMode("philosopher").filter((i) => isWriting(i) && i.type !== "article"));
    case "/philosopher/articles/":
      return listPage(p, C.pages.philosopherArticles, t("articles", "intro"), byMode("philosopher").filter((i) => i.type === "article"));
    case "/together/series/":
    case "/philosopher/series/": {
      const m = p.split("/")[1] as Mode;
      const lines = seriesOf(c, m).map((s) => `- [${linkText(seriesName(s, loc))}](${absoluteMd(seriesPath(m, s)!)}): ${C.lines.series}${txtLink(seriesPath(m, s)!)}`);
      return listPage(p, p.startsWith("/together") ? C.pages.togetherSeries : C.pages.philosopherSeries, C.lines.seriesIndex, [], lines.length ? [lines.join("\n")] : []);
    }
    case "/contact/":
      return listPage(p, C.pages.contact, C.lines.contact, null);
    case "/about/":
    case "/privacy/": {
      let page: ReturnType<typeof getPage>;
      try {
        page = getPage(p === "/about/" ? "about" : "privacy");
      } catch {
        return null; // no page file (a test fixture): no twin
      }
      const description = oneLine(page.summary) || page.title;
      const md = [`# ${oneLine(page.title)}`, page.summary ? `> ${oneLine(page.summary)}` : "", page.body, `${C.lines.htmlPage}: ${absolute(p)}`];
      return { path: p, title: page.title, description, markdown: `${md.filter(Boolean).join("\n\n")}\n` };
    }
  }
  // Label pages: series, category, tag.
  for (const m of MODES_ORDER) {
    for (const s of seriesOf(c, m)) if (seriesPath(m, s) === p) return listPage(p, seriesTitle(m, s), C.lines.series, m === "developer" ? developerSeriesParts(s) : seriesItems(c, m, s));
  }
  for (const x of loadHowComponents()) if (howComponentPath(x.slug) === p) return howComponentDoc(p, x);
  for (const cat of new Set(c.published.filter((i) => i.mode === "philosopher").map((i) => i.category))) {
    if (categoryPath("philosopher", cat) === p) {
      return listPage(p, categoryName(cat, loc), C.lines.category, byMode("philosopher").filter((i) => i.category === cat));
    }
  }
  // A tag inside one mode lists only that mode's items; /tags/<tag>/ (two or more modes) lists them all.
  for (const m of MODES_ORDER) {
    for (const tag of new Set(byMode(m).flatMap((i) => i.tags))) {
      if (decoded(modeTagPath(m, tag)) === p) return listPage(p, `${C.pages.tag}: ${tag} · ${MODE_TITLE[m]}`, C.lines.tag, byMode(m).filter((i) => i.tags.includes(tag)));
    }
  }
  for (const tag of new Set(c.published.flatMap((i) => i.tags))) {
    if (decoded(tagPath(tag)) === p) return listPage(p, `${C.pages.tag}: ${tag}`, C.lines.tag, c.published.filter((i) => i.tags.includes(tag)));
  }
  return null;
}

function sitePages(c: Ctx): { path: string; title: string; description: string }[] {
  const out: { path: string; title: string; description: string }[] = [];
  for (const p of ["/about/", "/contact/", "/privacy/"]) {
    if (!c.routes.has(p)) continue;
    const d = resolveWith(c, p);
    if (d) out.push({ path: p, title: d.title, description: d.description });
  }
  return out;
}

/** The Markdown twin of one public page, or null (not a public page: a 404). */
export function resolvePage(pagePath: string): PageDoc | null {
  return resolveWith(ctx(), pagePath);
}

/** /llms.txt (llmstxt.org): the title, a one-paragraph summary, then one section per mode listing every page. */
export function llmsTxt(): string {
  const c = ctx();
  const sections = MODES_ORDER.map((m) => {
    const items = c.published.filter((i) => i.mode === m);
    const lines = [
      `- [${linkText(MODE_TITLE[m])}](${absoluteMd(`/${m}/`)}): ${oneLine(modeDescription(m))}${txtLink(`/${m}/`)}`,
      ...modeIndexes(c, m).map((x) => `- [${linkText(x.title)}](${absoluteMd(x.path)}): ${oneLine(x.description)}${txtLink(x.path)}`),
      ...items.map(itemLine),
    ];
    return `## ${MODE_TITLE[m]}\n\n${lines.join("\n")}`;
  });
  const site = linksBlock(C.llms.sitePages, [
    { path: "/", title: SITE_NAME, description: msg("home", "metaDescription") },
    ...sitePages(c),
  ]);
  // Every tag page that exists: one per mode that carries the tag, plus the cross-mode page where two or more do.
  const tagPages = [
    ...MODES_ORDER.flatMap((m) =>
      [...new Set(c.published.filter((i) => i.mode === m).flatMap((i) => i.tags))].sort().map((t) => ({ path: modeTagPath(m, t), title: `${agentsCopy(localeOfMode(m)).pages.tag}: ${t} · ${MODE_TITLE[m]}` })),
    ),
    ...[...new Set(c.published.flatMap((i) => i.tags))].sort().map((t) => ({ path: tagPath(t), title: `${C.pages.tag}: ${t}` })),
  ].filter((x) => c.routes.has(decoded(x.path)));
  const optional = [
    `- [${linkText(C.llms.fullTitle)}](${absolute("/llms-full.txt")}): ${C.llms.fullTitle}`,
    ...tagPages.map((x) => `- [${linkText(x.title)}](${absoluteMd(x.path)}): ${C.lines.tag}${txtLink(x.path)}`),
  ];
  return [
    `# ${SITE_NAME}`,
    `> ${oneLine(msg("home", "metaDescription"))}`,
    C.llms.twinsNote,
    ...sections,
    site,
    `## ${C.llms.optional}\n\n${optional.join("\n")}`,
  ]
    .filter(Boolean)
    .join("\n\n")
    .concat("\n");
}

/** /llms-full.txt: every published item as Markdown (with its frontmatter), plus the about page. */
export function llmsFullTxt(): string {
  const c = ctx();
  const items = MODES_ORDER.flatMap((m) => c.published.filter((i) => i.mode === m));
  const about = c.routes.has("/about/") ? resolveWith(c, "/about/") : null;
  return [
    `# ${SITE_NAME}`,
    `> ${oneLine(msg("home", "metaDescription"))}`,
    ...(about ? [about.markdown.trim()] : []),
    ...items.map((i) => itemMarkdown(i).trim()),
  ]
    .join("\n\n")
    .concat("\n");
}
