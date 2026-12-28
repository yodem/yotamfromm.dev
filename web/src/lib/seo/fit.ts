// Search-snippet limits (r8 G4, R-TE-12): a title of at most 60 characters and a description of 70-160. Pure
// functions: pageMetadata() (src/lib/metadata.ts) runs every title and description through them.
import { copyOf } from "@/i18n/he";
import type { Locale } from "@/i18n/routing";

export const TITLE_MAX = 60;
export const DESC_MIN = 70;
export const DESC_MAX = 160;

const cut = (s: string, max: number): string => {
  if (s.length <= max) return s;
  const head = s.slice(0, max - 1);
  const space = head.lastIndexOf(" ");
  return `${(space > max / 2 ? head.slice(0, space) : head).replace(/[\s,.:;|-]+$/, "")}…`;
};

/**
 * The text of a <title> as the browser shows it ("<title> | <site>"). When the whole is longer than 60 characters
 * the title is cut at a word boundary, so the site name always survives. Returns the title part only.
 */
export function fitTitle(title: string, siteName: string): string {
  const t = title.replace(/\s+/g, " ").trim();
  const room = TITLE_MAX - (` | ${siteName}`).length;
  return t.length <= room ? t : cut(t, room);
}

/**
 * A description of 70-160 characters. Too long: cut at a word boundary. Too short: the site sentence
 * (messages seo.descriptionSuffix, in the page's locale) follows it, so a thin summary still tells a snippet who and what
 * the page is.
 */
export function fitDescription(description: string | undefined, fallback: string, locale: Locale = "he"): string {
  let d = (description ?? "").replace(/\s+/g, " ").trim() || fallback;
  if (d.length < DESC_MIN) {
    const sep = /[.!?:]$/.test(d) ? " " : ". ";
    d = `${d}${sep}${copyOf(locale).seo.descriptionSuffix}`;
  }
  return cut(d, DESC_MAX);
}
