import { getTranslations } from "next-intl/server";
import { labelNames } from "@/components/labels";
import { loadHowComponents } from "@/components/developer/how-i-work/components";
import { localeOfMode, type Locale } from "@/i18n/routing";
import { backLabels, crumbLabels } from "@/lib/breadcrumb-labels";
import { titleKey } from "@/lib/breadcrumbs";
import { categoryItems, seriesOf, tagsOf } from "@/lib/content";
import { developerSeries } from "@/lib/agents/dev-series";
import { pageItems } from "@/lib/preview";
import { categoryPath, howComponentPath, itemPath, modeTagPath, seriesPath } from "@/lib/routes";
import type { Mode } from "@/lib/schema";
import BreadcrumbTrail from "./BreadcrumbTrail";

// Names of the dynamic pages of one mode (items, series, categories, tags, "How I work" components), keyed by their
// path. Only that mode's pages: the shell is one per mode group, so a page's props carry its own mode's names and
// nothing else. The shared pages (home group) need none; their trail comes from the path.
async function titlesOf(mode: Mode | "home", locale: Locale): Promise<Record<string, string>> {
  if (mode === "home") return {};
  const t = await getTranslations({ locale, namespace: "labels" });
  const names = await labelNames(locale);
  const out: Record<string, string> = {};
  const put = (path: string | undefined, title: string) => {
    if (path) out[titleKey(path)] = title;
  };
  for (const i of pageItems({ mode })) put(itemPath(i), i.title);
  for (const tag of tagsOf(mode)) put(modeTagPath(mode, tag), t("tagTitle", { tag }));
  if (mode === "developer") {
    // A developer series is read from the blog, so its crumb says what it is; the other modes list series under "Series".
    for (const s of developerSeries()) put(seriesPath(mode, s.slug), t("seriesTitle", { name: names.series(s.slug) }));
    for (const c of loadHowComponents()) put(howComponentPath(c.slug), c.title);
  } else {
    for (const s of seriesOf(mode)) put(seriesPath(mode, s), names.series(s));
  }
  if (mode === "philosopher") {
    for (const c of new Set(pageItems({ mode }).map((i) => i.category))) if (categoryItems(mode, c).length) put(categoryPath(mode, c), t("categoryTitle", { name: names.category(c) }));
  }
  return out;
}

// The trail of every non-home page, rendered once in the shell (RootShell). It cannot know the page from the server
// (a layout never sees the leaf path, and reading headers would make the static pages dynamic), so the fixed names and
// this mode's page names go down as props and the client component picks the trail from usePathname().
export default async function Breadcrumbs({ mode }: { mode: Mode | "home" }) {
  const locale = localeOfMode(mode);
  return <BreadcrumbTrail data={{ labels: crumbLabels(locale), titles: await titlesOf(mode, locale) }} {...backLabels(locale)} />;
}
