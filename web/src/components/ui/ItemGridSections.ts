// R6: each mode's home shows only the newest few of every section; the full index of each section lists them all.
// Pure helpers, so the pages and the unit tests (tests/unit/cards.test.tsx) share one rule.

/** How many items (or series) each home section shows. */
export const HOME_LIMIT = 3;

type Dated = { slug: string; publishedAt: string };

/** Newest first by publishedAt; ties keep the incoming order (the content loader's order). */
export function newestFirst<T extends Dated>(items: readonly T[]): T[] {
  return items
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => b.item.publishedAt.localeCompare(a.item.publishedAt) || a.idx - b.idx)
    .map((x) => x.item);
}

/** The newest `n` items of a section. */
export const latest = <T extends Dated>(items: readonly T[], n = HOME_LIMIT): T[] => newestFirst(items).slice(0, n);

/** The first `n` of a list that is already ordered (series slugs come most recently active first). */
export const firstOf = <T>(xs: readonly T[], n = HOME_LIMIT): T[] => xs.slice(0, n);

/** One home section: what it shows, and how many its full index holds. */
export interface Section<T> {
  shown: T[];
  total: number;
}

const section = <T extends Dated>(items: readonly T[]): Section<T> => ({ shown: latest(items), total: items.length });
const slugs = (xs: readonly string[]): Section<string> => ({ shown: firstOf(xs), total: xs.length });

/** Developer home: the workbench holds the newest projects, then the newest writing. */
export const developerSections = <T extends Dated>(s: { projects: readonly T[]; writing: readonly T[] }) => ({
  projects: section(s.projects),
  writing: section(s.writing),
});

/** Philosopher home. The masthead already carries the lead piece, so the sections leave it out before taking the
 * newest three (no piece twice on one page). */
export function philosopherSections<T extends Dated>(s: { posts: readonly T[]; articles: readonly T[]; series: readonly string[] }, lead?: Pick<T, "slug">) {
  const notLead = (i: T) => !lead || i.slug !== lead.slug;
  return { posts: section(s.posts.filter(notLead)), articles: section(s.articles.filter(notLead)), series: slugs(s.series) };
}

/** Together home: the newest posts (without the one the opener carries), then the most recently active series. */
export const togetherSections = <T extends Dated>(s: { posts: readonly T[]; series: readonly string[] }, lead?: Pick<T, "slug">) => ({
  posts: section(s.posts.filter((i) => !lead || i.slug !== lead.slug)),
  series: slugs(s.series),
});
