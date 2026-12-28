// Typed JSON-LD builders (r7 O3). schema-dts is not a dependency yet, so the few types used are hand-typed here;
// swapping them for schema-dts later changes only this file. Every value must match the visible page text.
import { markdownPath } from "@/lib/agents/twin";
import type { Locale } from "@/i18n/routing";
import { siteName, siteUrl } from "@/lib/site";
import { PERSON } from "./config";

export type JsonLdNode = { "@type": string; "@id"?: string; [k: string]: unknown };
export type JsonLdDoc = { "@context": "https://schema.org"; "@graph": JsonLdNode[] } | ({ "@context": "https://schema.org" } & JsonLdNode);

export const abs = (p: string): string => (/^https?:\/\//.test(p) ? p : `${siteUrl()}${p.startsWith("/") ? "" : "/"}${p}`);
export const websiteId = () => `${siteUrl()}/#website`;
export const personId = () => `${siteUrl()}/#yotam`;

/** Serialise for a <script type="application/ld+json">: "<" is escaped so no "</script>" can end it early. */
export const serializeJsonLd = (doc: unknown): string => JSON.stringify(doc).replace(/</g, "\\u003c");

export interface PersonFacts {
  description?: string;
  /** From the published CV facts only. */
  jobTitle?: string;
  worksFor?: { name: string; url?: string };
  alumniOf?: { name: string; url?: string }[];
  /** Extra real profiles (LinkedIn, public Trove) once Yotam supplies them. Never the site's own homepage. */
  sameAs?: string[];
}

export function personNode(f: PersonFacts = {}, locale: Locale = "he"): JsonLdNode {
  const img = abs(PERSON.photo);
  return {
    "@type": "Person",
    "@id": personId(),
    name: locale === "en" ? PERSON.alternateName : PERSON.name,
    alternateName: locale === "en" ? PERSON.name : PERSON.alternateName,
    url: abs("/about/"),
    image: { "@type": "ImageObject", url: img, contentUrl: img },
    ...(f.description ? { description: f.description } : {}),
    jobTitle: f.jobTitle ?? (locale === "en" ? PERSON.jobTitleEn : PERSON.jobTitle),
    ...(f.worksFor ? { worksFor: { "@type": "Organization", ...f.worksFor } } : {}),
    ...(f.alumniOf?.length ? { alumniOf: f.alumniOf.map((o) => ({ "@type": "CollegeOrUniversity", ...o })) } : {}),
    sameAs: [PERSON.github, ...(f.sameAs ?? [])].filter((u) => u.replace(/\/+$/, "") !== siteUrl()),
  };
}

/** WebSite has no SearchAction: the site search was removed (r7 S1). */
export function websiteNode(locale: Locale = "he"): JsonLdNode {
  return { "@type": "WebSite", "@id": websiteId(), url: `${siteUrl()}/`, name: siteName(locale), inLanguage: locale, publisher: { "@id": personId() } };
}

export const siteGraph = (f: PersonFacts = {}, locale: Locale = "he"): JsonLdDoc => ({
  "@context": "https://schema.org",
  "@graph": [websiteNode(locale), personNode(f, locale)],
});

export function breadcrumbList(crumbs: { name: string; path: string }[]): JsonLdNode {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: abs(c.path) })),
  };
}

export interface ProfilePageInput {
  path: string;
  name: string;
  dateCreated: string;
  dateModified: string;
}
export const profilePage = (p: ProfilePageInput): JsonLdNode => ({
  "@type": "ProfilePage",
  "@id": `${abs(p.path)}#profile`,
  url: abs(p.path),
  name: p.name,
  inLanguage: "he",
  dateCreated: p.dateCreated,
  dateModified: p.dateModified,
  isPartOf: { "@id": websiteId() },
  mainEntity: { "@id": personId() },
});

export interface ArticleInput {
  path: string;
  headline: string;
  description?: string;
  /** "Article" for philosopher articles, "BlogPosting" for posts. */
  type: "Article" | "BlogPosting";
  /** The page's language (default Hebrew; the developer section is English). */
  inLanguage?: Locale;
  datePublished: string;
  /** Falls back to datePublished: never the build time. */
  dateModified?: string;
  image?: string;
  tags?: string[];
}
export const articleNode = (a: ArticleInput): JsonLdNode => ({
  "@type": a.type,
  "@id": `${abs(a.path)}#article`,
  headline: a.headline,
  ...(a.description ? { description: a.description } : {}),
  ...(a.image ? { image: [abs(a.image)] } : {}),
  datePublished: a.datePublished,
  dateModified: a.dateModified ?? a.datePublished,
  inLanguage: a.inLanguage ?? "he",
  author: { "@type": "Person", "@id": personId(), name: a.inLanguage === "en" ? PERSON.alternateName : PERSON.name, url: abs("/about/") },
  publisher: { "@id": personId() },
  isPartOf: { "@id": websiteId() },
  mainEntityOfPage: { "@type": "WebPage", "@id": abs(a.path) },
  ...(a.tags?.length ? { keywords: a.tags.join(", ") } : {}),
});

/** A page's own graph: its nodes under one @context. */
export const pageGraph = (...nodes: JsonLdNode[]): JsonLdDoc => ({ "@context": "https://schema.org", "@graph": nodes });

// ---- HTTP Link headers (O8) -------------------------------------------------------------------------------

/** `Link` header value announcing a page's Markdown twin and the llms.txt that describes the site. */
export function agentLinkHeader(pagePath: string): string {
  return [`<${markdownPath(pagePath)}>; rel="alternate"; type="text/markdown"`, `</llms.txt>; rel="describedby"; type="text/plain"`].join(", ");
}

/** Reserved for a later English locale: one slug map, emitted reciprocally with x-default. Hebrew only today, so empty. */
export function hreflangAlternates(_pagePath: string): Record<string, string> {
  return {};
}
