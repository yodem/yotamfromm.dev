export const SITE_NAME = "יותם פרום";
/** The site's name on the English (developer) pages: titles, Open Graph, feeds, JSON-LD. */
export const SITE_NAME_EN = "Yotam Fromm";
export const siteName = (l: "he" | "en"): string => (l === "en" ? SITE_NAME_EN : SITE_NAME);
export const EMPLOYER_URL = "https://github.com/Sefaria";

/** The site's epigraph, exactly as Yotam gave it (the missing ט restored). Used everywhere it appears. */
export const EPIGRAPH = "טוֹב אֲשֶׁר תֶּאֱחֹז בָּזֶה וְגַם מִזֶּה אַל תַּנַּח אֶת יָדֶךָ כִּי יְרֵא אֱלֹהִים יֵצֵא אֶת כֻּלָּם.";
export const EPIGRAPH_REF = "קהלת ז, יח";

/** The label every item that is not Yotam's own material carries. */
export const SAMPLE_LABEL = "דוגמה — יותם כותב את הגרסה האמיתית";
/** Shown on every draft in the local draft preview (PREVIEW_DRAFTS=1); drafts never reach a public build. */
export const DRAFT_LABEL = "טיוטה — לא פורסם";
export const DRAFT_BANNER = "טיוטה — לא פורסם. העמוד הזה נראה רק בתצוגה המקדימה המקומית; הוא לא באתר הציבורי, לא בפיד, לא במפת האתר ולא בחיפוש.";

/** The English counterparts (the developer section), and the lookup by locale. */
export const SAMPLE_LABEL_EN = "Sample: Yotam writes the real version";
export const DRAFT_LABEL_EN = "Draft: not published";
export const DRAFT_BANNER_EN =
  "Draft: not published. This page shows only in the local preview; it is not on the public site, in the feed, in the sitemap or in search.";
export const sampleLabel = (l: "he" | "en"): string => (l === "en" ? SAMPLE_LABEL_EN : SAMPLE_LABEL);
export const draftLabel = (l: "he" | "en"): string => (l === "en" ? DRAFT_LABEL_EN : DRAFT_LABEL);
export const draftBanner = (l: "he" | "en"): string => (l === "en" ? DRAFT_BANNER_EN : DRAFT_BANNER);

// Placeholder origin until a domain exists. Override with SITE_URL at build time; on a Vercel build without it,
// the deployment's own URL is used so preview link cards resolve.
export function siteUrl(): string {
  const vercel = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined;
  return (process.env.SITE_URL || vercel || "https://yotamfromm.example").replace(/\/+$/, "");
}
