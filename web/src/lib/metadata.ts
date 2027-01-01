import { markdownPath, textPath } from "@/lib/agents/twin";
import type { Metadata } from "next";
import { modeOfPath, normalise, SCENE_OF, type Scene } from "./modes";
import { fitDescription, fitTitle } from "./seo/fit";
import { itemAt } from "./seo/routes";
import { localeOfMode, OG_LOCALE, type Locale } from "@/i18n/routing";
import { siteName, siteUrl } from "./site";

/** One static card image per scene, in public/og/ (made by scripts/make-og.mjs; no runtime image generation). */
export const OG_IMAGE_SIZE = { width: 1200, height: 630 } as const;
/** Each scene has its own card with its own character (make-og.mjs draws home, dev, together, phil). */
export const ogImagePath = (scene: Scene) => `/og/${scene}.jpg`;

export interface PageMetaOptions {
  /** "article" for posts and articles, "website" (default) for everything else */
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  /** A page of its own that is not for search engines or agents: noindex, and no Markdown or text twin named. */
  unlisted?: boolean;
}

/**
 * Title, description, canonical, Open Graph and Twitter for a public page. `pathname` is the site path
 * ("/developer/cv/"). The language is the page's mode's (English for /developer/..., Hebrew elsewhere): the site name in
 * the title, og:locale and the description suffix follow it. No hreflang alternates: no page exists in two languages.
 */
export function pageMetadata(pathname: string, rawTitle: string, rawDescription?: string, opts: PageMetaOptions = {}): Metadata {
  const url = normalise(pathname);
  const locale = localeOfMode(modeOfPath(url) ?? "home");
  const SITE_NAME = siteName(locale);
  // r8 G4 (R-TE-12): "<title> | <site>" of at most 60 characters, a description of 70-160.
  const title = url === "/" ? rawTitle : fitTitle(rawTitle, SITE_NAME);
  const description = fitDescription(rawDescription, rawTitle, locale);
  const fullTitle = url === "/" ? title : `${title} | ${SITE_NAME}`;
  // r7 O2: an item uses its own cover as the card (a published item only); every other page uses its scene's card.
  const cover = itemAt(url)?.image;
  const image = cover
    ? { url: cover.src, alt: cover.alt }
    : { url: ogImagePath(SCENE_OF[modeOfPath(url) ?? "home"]), ...OG_IMAGE_SIZE, alt: SITE_NAME };
  const type = opts.type ?? "website";
  return {
    title: url === "/" ? { absolute: title } : title,
    description,
    // r6 G26: every page names its Markdown twin (and keeps the RSS alternate a page-level `alternates` would replace).
    alternates: {
      canonical: url,
      types: { ...(opts.unlisted ? {} : { "text/markdown": markdownPath(url), "text/plain": textPath(url) }), "application/rss+xml": "/rss/all.xml" },
    },
    ...(opts.unlisted ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: SITE_NAME,
      locale: OG_LOCALE[locale],
      images: [image],
      ...(type === "article"
        ? { type: "article" as const, publishedTime: opts.publishedTime, modifiedTime: opts.modifiedTime, authors: [`${siteUrl()}/about/`] }
        : { type: "website" as const }),
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [image.url] },
  };
}

/** The root metadata of a layout: the site name (the title template) in the group's language. */
export const baseMetadataFor = (locale: Locale): Metadata => ({
  metadataBase: new URL(siteUrl()),
  title: { default: siteName(locale), template: `%s | ${siteName(locale)}` },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icon-32.png", sizes: "32x32", type: "image/png" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  alternates: { types: { "application/rss+xml": "/rss/all.xml" } },
});

export const baseMetadata: Metadata = baseMetadataFor("he");
