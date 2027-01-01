// The fixed breadcrumb names and the "back to ..." phrases, read from the mode's catalogue (messages/he.json, or
// messages/en.json for the developer section). Server code only (the client gets them as props).
import { copyOf } from "@/i18n/he";
import type { Locale } from "@/i18n/routing";
import type { CrumbLabels } from "./breadcrumbs";

export function crumbLabels(locale: Locale = "he"): CrumbLabels {
  const M = copyOf(locale);
  const b = M.breadcrumbs;
  return {
    home: b.home,
    developer: M.modes.developer,
    together: M.modes.together,
    philosopher: M.modes.philosopher,
    blog: M.nav.blog,
    projects: M.nav.projects,
    cv: M.nav.cv,
    articles: M.nav.articles,
    series: M.nav.series,
    howIWork: b.howIWork,
    about: M.nav.about,
    contact: M.nav.contact,
    privacy: b.privacy,
    search: M.search.title,
    tag: M.labels.tagTitle,
  };
}

export const backLabels = (locale: Locale = "he") => {
  const b = copyOf(locale).breadcrumbs;
  return { aria: b.aria, backPrefix: b.backPrefix, backHome: b.backHome };
};
