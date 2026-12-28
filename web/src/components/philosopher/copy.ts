// Copy for the Philosopher and shared Read surfaces, from messages/he.json (philosopher.ui). Server components only.
import { copyOf, HE, heT, tFor } from "@/i18n/he";
import type { Locale } from "@/i18n/routing";

const U = HE.philosopher.ui;
const t = () => heT("philosopher.ui");

/** The chapter contents of a post or article (P4), and each chapter's own reading time. */
export const CONTENTS = U.contents;
/** The folded contents summary's count: "5 פרקים" (one chapter: "פרק אחד"). */
export const chapterCount = (n: number) => (n === 1 ? "פרק אחד" : `${n} פרקים`);
export const chapterTime = (n: number) => t()("chapterTime", { n });
/** The same for a page of another locale (the developer posts are English). */
export const contentsOf = (locale: Locale) => copyOf(locale).philosopher.ui.contents;
export const chapterTimeOf = (locale: Locale, n: number) => tFor(locale, "philosopher.ui")("chapterTime", { n });

/** The links from the Philosopher home's recent list to the two indexes. */
export const ALL_ARTICLES = U.allArticles;
export const ALL_POSTS = U.allPosts;

/** The blog index (P3): posts and study notes, with the series and topics as entry points. */
export const BLOG_TITLE = U.blogTitle;
export const BLOG_LEAD = U.blogLead;
export const BLOG_SERIES = U.blogSeries;
export const BLOG_TOPICS = U.blogTopics;
export const BLOG_POSTS = U.blogPosts;

/** Counts under each interest (categories and series). Derived from the published items, never invented. */
export const piecesCount = (n: number) => t()("piecesCount", { n });
export const partsCount = (n: number) => t()("partsCount", { n });

/** The series page's ordered parts: "חלק 2". */
export const partLabel = (n: number) => t()("partLabel", { n });

/** The articles index and the label pages: a short line under the title. */
export const SERIES_LEAD = U.seriesLead;
export const CATEGORY_LEAD = U.categoryLead;
export const TAG_LEAD = U.tagLead;

/** The heading of the next reading, in the chapters column (r8 P2). */
export const NEXT_READING = U.nextReading;
