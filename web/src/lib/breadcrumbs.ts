// The breadcrumb trail of a public page, from its path (pure: the client component and the item JSON-LD both call it, so
// the visible trail and the BreadcrumbList cannot drift). A page with no trail (the home, a mode's home, a 404, an
// unknown slug) gets null. The names of dynamic pages (an item, a series, a tag) come in `titles`, keyed by the
// decoded path with both slashes ("/developer/blog/x/"): the server builds that map from the content, so a path that
// is not a real page is not in it.
import { MODE_HOME, MODES, normalise, segments, type Mode } from "./modes";

export interface Crumb {
  name: string;
  /** Absent on the last crumb: the page you are on. */
  href?: string;
}

/** Fixed names, from messages/he.json (breadcrumbs, modes, nav). `tag` is the raw "תגית: {tag}" template. */
export interface CrumbLabels {
  home: string;
  developer: string;
  together: string;
  philosopher: string;
  blog: string;
  projects: string;
  cv: string;
  articles: string;
  series: string;
  howIWork: string;
  about: string;
  contact: string;
  privacy: string;
  search: string;
  tag: string;
}

export interface CrumbData {
  labels: CrumbLabels;
  titles: Record<string, string>;
}

// The sections of each mode, by first path segment after the mode. `index` = the section has a page of its own;
// `href` is where its crumb leads (philosopher posts sit under the blog index).
type Section = { name: keyof CrumbLabels; href: string; index: boolean };
const SECTIONS: Record<Mode, Record<string, Section>> = {
  developer: {
    blog: { name: "blog", href: "/developer/blog/", index: true },
    projects: { name: "projects", href: "/developer/projects/", index: true },
    cv: { name: "cv", href: "/developer/cv/", index: true },
    "how-i-work": { name: "howIWork", href: "/developer/how-i-work/", index: true },
    search: { name: "search", href: "/developer/search/", index: true },
  },
  together: {
    posts: { name: "blog", href: "/together/posts/", index: true },
    series: { name: "series", href: "/together/series/", index: true },
  },
  philosopher: {
    blog: { name: "blog", href: "/philosopher/blog/", index: true },
    posts: { name: "blog", href: "/philosopher/blog/", index: false },
    articles: { name: "articles", href: "/philosopher/articles/", index: true },
    series: { name: "series", href: "/philosopher/series/", index: true },
  },
};
// Label pages that have no index of their own sit under a section: a developer series is read from the blog, a
// philosopher category is a topic of the blog.
const UNDER: Partial<Record<Mode, Record<string, Section>>> = {
  developer: { series: SECTIONS.developer.blog },
  philosopher: { category: SECTIONS.philosopher.blog },
};
const SHARED: Record<string, keyof CrumbLabels> = { about: "about", contact: "contact", privacy: "privacy", search: "search" };

const decode = (s: string): string => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

/** The key `titles` uses for a path: decoded, with a leading and trailing slash. */
export const titleKey = (pathname: string): string => decode(normalise(pathname));

export function trailFor(pathname: string, { labels, titles }: CrumbData): Crumb[] | null {
  const segs = segments(decode(pathname));
  const [first, second] = segs;
  if (!first) return null;
  const title = titles[titleKey(pathname)];
  const home: Crumb = { name: labels.home, href: "/" };

  const mode = MODES.find((m) => m === first);
  if (!mode) {
    if (segs.length === 1 && SHARED[first]) return [home, { name: labels[SHARED[first]] }];
    // The cross-mode tag page: the tag is the segment itself.
    if (first === "tags" && segs.length === 2) return [home, { name: labels.tag.replace("{tag}", second) }];
    return null;
  }
  if (segs.length === 1) return null;
  const root: Crumb = { name: labels[mode], href: MODE_HOME[mode] };
  const leaf = (parent: Section | undefined): Crumb[] | null =>
    title ? [root, ...(parent ? [{ name: labels[parent.name], href: parent.href }] : []), { name: title }] : null;

  if (second === "tags") return segs.length === 3 ? leaf(undefined) : null;
  const under = UNDER[mode]?.[second];
  if (under) return segs.length === 3 ? leaf(under) : null;
  const sec = SECTIONS[mode][second];
  if (!sec) return null;
  if (segs.length === 2) return sec.index ? [root, { name: labels[sec.name] }] : null;
  return segs.length === 3 ? leaf(sec) : null;
}

/** The crumb the phone's back link leads to: the parent of the page (null on a one-crumb trail). */
export const parentOf = (trail: Crumb[]): Crumb | null => (trail.length >= 2 ? trail[trail.length - 2] : null);
