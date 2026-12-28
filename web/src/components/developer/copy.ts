// Copy for the developer surfaces, from the catalogue's developer.ui: English (messages/en.json) for the developer
// section, Hebrew (messages/he.json) as the default. Server components only.
// No samples live here: every project, post and link on the developer side comes from content/items/developer.
import { copyOf, HE } from "@/i18n/he";
import type { Locale } from "@/i18n/routing";

export const DEV = HE.developer.ui;
export const devCopy = (locale: Locale = "he") => copyOf(locale).developer.ui;
