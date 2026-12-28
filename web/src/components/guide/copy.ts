// The guide's copy (r6 G21), from the catalogue's "guide" namespace: Hebrew (messages/he.json) by default, English
// (messages/en.json) for the developer section via guideCopy(locale). Server code only. The hint texts of each page
// are under guide.hints; the alts describe the pictures; no invented facts.
import { copyOf, HE } from "@/i18n/he";
import type { Locale } from "@/i18n/routing";

export const GUIDE_COPY = HE.guide;
export const guideCopy = (locale: Locale = "he") => copyOf(locale).guide;
