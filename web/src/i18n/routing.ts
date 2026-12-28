import { defineRouting } from "next-intl/routing";
import type { Mode } from "@/lib/schema";

// Two locales, no prefix in any URL (r12): Hebrew for the home, together and philosopher; English for the developer
// section. The app tree has no [locale] segment and the proxy runs no locale middleware, so `/developer/` is the real
// path and the locale is a function of the page's mode (localeOfMode), never of the URL. next-intl stays configured so
// getTranslations({ locale }) reads the right catalogue: messages/he.json and messages/en.json.
export const routing = defineRouting({
  locales: ["he", "en"],
  defaultLocale: "he",
  localePrefix: "never",
});

export type Locale = (typeof routing.locales)[number];
export const LOCALES: readonly Locale[] = routing.locales;
/** The locale of a page that belongs to no mode (the home, the shared pages, the admin): Hebrew. */
export const LOCALE: Locale = routing.defaultLocale;
export const RTL_LOCALES: readonly string[] = ["he"];
export const dirOf = (l: string): "rtl" | "ltr" => (RTL_LOCALES.includes(l) ? "rtl" : "ltr");
export const isLocale = (l: string): l is Locale => (LOCALES as readonly string[]).includes(l);

/** The locale a mode's pages render in: the developer section is English, everything else Hebrew. */
export function localeOfMode(mode: Mode | "home" | undefined): Locale {
  return mode === "developer" ? "en" : "he";
}
/** lang and dir for an element whose language differs from its page's (a Hebrew developer item inside the English
 * section): nothing when they match, so the page's own lang and dir stay in charge. */
export const langAttrs = (contentLang: Locale, pageLocale: Locale): { lang?: Locale; dir?: "rtl" | "ltr" } =>
  contentLang === pageLocale ? {} : { lang: contentLang, dir: dirOf(contentLang) };
/**
 * `dir="auto"` for text that has no known language (the How I work pages read JSON written in Hebrew until it is rewritten)
 * on a page of this locale: its first strong letter sets its direction on the English pages; on the Hebrew pages nothing
 * changes (undefined renders no attribute). Text of an item uses langAttrs(item.lang, page) instead: the item knows its language.
 */
export const autoDir = (pageLocale: Locale): "auto" | undefined => (pageLocale === "en" ? "auto" : undefined);
/** The BCP 47 tag of a locale, for <html lang>, Open Graph and feeds. */
export const OG_LOCALE: Record<Locale, string> = { he: "he_IL", en: "en_US" };
