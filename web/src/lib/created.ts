// The day a piece was created orders every list and is the date a reader sees; publishedAt and updatedAt keep their own
// jobs (feed, digest, sitemap, page metadata). Pure: no file or server imports.
import { formatDate } from "./paths";

type Dated = { createdAt?: string; publishedAt: string };
type Ordered = Dated & { slug: string; series?: { order: number } };

/** The item's creation day: createdAt, else publishedAt. */
export const createdOf = (i: Dated): string => i.createdAt || i.publishedAt;

/** The site's one order: newest creation day first, a later part of a series first on the same day, then by slug. */
export const byCreated = (a: Ordered, b: Ordered): number =>
  createdOf(b).localeCompare(createdOf(a)) || (b.series?.order ?? 0) - (a.series?.order ?? 0) || a.slug.localeCompare(b.slug);

/** A date as a reader sees it, for <time>. An estimated date is month and year only, in the text and in dateTime. */
export function readerDate(iso: string, approx?: boolean, locale = "he"): { dateTime: string; text: string } {
  if (!approx) return { dateTime: iso, text: formatDate(iso, locale) };
  const text = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));
  return { dateTime: iso.slice(0, 7), text };
}

/** The publication day as a reader sees it. createdApprox is about createdAt, so the publication day is month and year
 * only when it is that same estimated day; a day of its own is exact. */
export const publishedReader = (i: Dated & { createdApprox?: boolean }, locale = "he") =>
  readerDate(i.publishedAt, i.createdApprox && i.publishedAt === createdOf(i), locale);

/** The publication day as a full date for feeds and metadata that need one; none when it is an estimate
 * (publishedReader's rule), so an estimate never goes out as an exact day. */
export const publishedExact = (i: Dated & { createdApprox?: boolean }): string | undefined =>
  publishedReader(i).dateTime === i.publishedAt ? i.publishedAt : undefined;
