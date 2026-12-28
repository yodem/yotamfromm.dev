import labels from "../../content/labels.json";
import { LOCALE, type Locale } from "@/i18n/routing";

type Names = Record<string, { he: string; en?: string }>;

/** Display names for category and series slugs, read from content/labels.json (the one source), falling back to the slug itself. */
export async function labelNames(locale: Locale = LOCALE) {
  const pick = (table: Names, slug: string) => {
    const e = table[slug];
    const name = e ? (locale === "en" ? e.en : e.he) : undefined;
    return name || slug;
  };
  return {
    category: (slug: string) => pick(labels.categories as Names, slug),
    series: (slug: string) => pick(labels.series as Names, slug),
  };
}
