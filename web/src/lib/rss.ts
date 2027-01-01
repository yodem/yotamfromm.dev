// RSS 2.0. One feed of everything (one newsletter, one list: "someone subscribes to me, not to one method")
// plus one per mode. Hebrew, except the developer section: its feed is English (`<language>en`) and, in the feed of
// everything, each developer item says `<dc:language>en</dc:language>`. Items come from getPublished() only. No email address anywhere.
import { localeOfMode, type Locale } from "@/i18n/routing";
import { publishedExact } from "./created";
import { getPublished } from "./items";
import { itemPath } from "./routes";
import { MODES, type Item, type Mode } from "./schema";
import { sampleLabel, SITE_NAME, SITE_NAME_EN, siteUrl } from "./site";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export type Feed = "all" | Mode;
export const FEEDS: readonly Feed[] = ["all", ...MODES];

const TITLES: Record<Feed, string> = {
  all: SITE_NAME,
  developer: `${SITE_NAME_EN}: Developer`,
  together: `${SITE_NAME}: יחד`,
  philosopher: `${SITE_NAME}: פילוסוף`,
};

const HOME: Record<Feed, string> = { all: "/", developer: "/developer/", together: "/together/", philosopher: "/philosopher/" };

export const isFeed = (f: string): f is Feed => (FEEDS as readonly string[]).includes(f);

/** The language of a feed: the developer feed is English, the rest Hebrew. */
export const feedLocale = (feed: Feed): Locale => localeOfMode(feed === "developer" ? "developer" : undefined);

function item(i: Item): string {
  const link = `${siteUrl()}${itemPath(i)}`;
  const lang = i.lang;
  const day = publishedExact(i); // pubDate is optional: none for an estimated day
  const summary = i.sample ? `${sampleLabel(lang)}. ${i.summary}` : i.summary;
  return [
    "    <item>",
    `      <title>${esc(i.title)}</title>`,
    `      <link>${esc(link)}</link>`,
    `      <guid isPermaLink="true">${esc(link)}</guid>`,
    ...(day ? [`      <pubDate>${new Date(`${day}T12:00:00Z`).toUTCString()}</pubDate>`] : []),
    `      <description>${esc(summary)}</description>`,
    ...i.tags.map((t) => `      <category>${esc(t)}</category>`),
    `      <dc:language>${lang}</dc:language>`,
    "    </item>",
  ].join("\n");
}

export function renderFeed(feed: Feed = "all"): string {
  // A feed is ordered by publication (publishedAt), not by the site's creation order.
  const items = getPublished(feed === "all" ? {} : { mode: feed }).sort(
    (a, b) => b.publishedAt.localeCompare(a.publishedAt) || (b.series?.order ?? 0) - (a.series?.order ?? 0) || a.slug.localeCompare(b.slug),
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">',
    "  <channel>",
    `    <title>${esc(TITLES[feed])}</title>`,
    `    <link>${esc(siteUrl() + HOME[feed])}</link>`,
    `    <description>${esc(TITLES[feed])}</description>`,
    `    <language>${feedLocale(feed)}</language>`,
    `    <atom:link href="${esc(`${siteUrl()}/rss/${feed}.xml`)}" rel="self" type="application/rss+xml" />`,
    ...items.map(item),
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}
