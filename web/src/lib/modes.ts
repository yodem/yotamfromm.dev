// The three modes and the mode toggle's route map. Paths are site paths with a trailing slash and no locale
// ("/developer/blog/x/"). Pure functions: the header's toggle and the tests use them.
import { MODES, type Mode } from "./schema";
import { NAV_DATA } from "./nav-data";

export { MODES, type Mode };

export const MODE_HOME: Record<Mode, string> = {
  developer: "/developer/",
  together: "/together/",
  philosopher: "/philosopher/",
};

/** The URL segment of each mode is its name. */
const SEGMENT: Record<string, Mode> = { developer: "developer", together: "together", philosopher: "philosopher" };

/** Splits a path into segments, dropping query, hash and empty parts. */
export function segments(pathname: string): string[] {
  return pathname.split("?")[0].split("#")[0].split("/").filter(Boolean);
}

/** Normalises to a leading and trailing slash ("/" for the home page). */
export function normalise(pathname: string): string {
  const s = segments(pathname);
  return s.length ? `/${s.join("/")}/` : "/";
}

/** The mode a path belongs to, or null for shared pages (home, about, search, tags...). */
export function modeOfPath(pathname: string): Mode | null {
  return SEGMENT[segments(pathname)[0] ?? ""] ?? null;
}

/** What kind of page a mode path is, in terms every mode can answer. */
export type Section = "home" | "blog" | "articles" | "projects" | "cv" | "series" | "category";

export function sectionOf(pathname: string): Section | null {
  const [m, sub] = segments(pathname);
  const mode = SEGMENT[m ?? ""];
  if (!mode) return null;
  if (!sub) return "home";
  if (mode === "developer") {
    if (sub === "blog") return "blog";
    if (sub === "projects") return "projects";
    if (sub === "cv") return "cv";
  }
  if (mode === "together") {
    if (sub === "posts") return "blog";
    if (sub === "series") return "series";
  }
  if (mode === "philosopher") {
    if (sub === "posts" || sub === "blog") return "blog";
    if (sub === "articles") return "articles";
    if (sub === "series") return "series";
    if (sub === "category") return "category";
  }
  return "home";
}

// Where each kind of page lands in each mode. Missing entries fall back to the mode's home. Only index pages are
// targets: a leaf (one post, one project) maps to its section's index, because slugs do not cross modes.
// Every mode has a full index per section (R6); the developer has no series pages, so a series lands on its home.
const TARGET: Record<Mode, Partial<Record<Section, string>>> = {
  developer: { blog: "/developer/blog/", articles: "/developer/blog/", projects: "/developer/projects/", cv: "/developer/cv/" },
  together: { blog: "/together/posts/", articles: "/together/posts/", series: "/together/series/" },
  philosopher: {
    blog: "/philosopher/blog/",
    articles: "/philosopher/articles/",
    projects: "/philosopher/articles/",
    series: "/philosopher/series/",
  },
};

/**
 * The counterpart of `pathname` in mode `to`: the same kind of page where that mode has one, else `to`'s home.
 * Shared pages (/, /about, /search, /tags/x) map to `to`'s home. Inside the same mode the path is kept.
 */
export function counterpart(pathname: string, to: Mode): string {
  const from = modeOfPath(pathname);
  if (from === to) return normalise(pathname);
  const section = sectionOf(pathname);
  if (!section || section === "home") return MODE_HOME[to];
  return TARGET[to][section] ?? MODE_HOME[to];
}

/** A mode's own section links (the header appends the shared links: search, about, contact). */
export interface ModeNavItem {
  href: string;
  label: string;
}

/** Philosopher sections (R2 P2/P3): overview, blog, articles. No category links: Talmud and Jewish philosophy are
 * series and categories inside the blog, not nav entries. */
export const PHILOSOPHER_NAV: readonly ModeNavItem[] = NAV_DATA.menus.philosopher.flatMap((item) =>
  "label" in item ? [{ href: item.href, label: item.label }] : [],
);

/** The scene (colour set in tokens.css) of each mode; together has its own (warm paper with terminal islands). */
export type Scene = "home" | "dev" | "together" | "phil";
export const SCENE_OF: Record<Mode | "home", Scene> = {
  home: "home",
  developer: "dev",
  together: "together",
  philosopher: "phil",
};
