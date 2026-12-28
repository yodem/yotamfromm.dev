import { getTranslations } from "next-intl/server";
import AppLink from "@/components/AppLink";
import { labelNames } from "@/components/labels";
import ViewCount from "@/components/engagement/ViewCount";
import ItemExport from "@/components/export/ItemExport";
import ImageSlot from "@/components/slots/ImageSlot";
import { DraftBanner, SampleTag } from "@/components/ui";
import { langAttrs, localeOfMode } from "@/i18n/routing";
import { modeTagPath } from "@/lib/routes";
import type { Item } from "@/lib/schema";
import ProjectStory from "./ProjectStory";

// One project (Read mode): name, one line, image, then the story rows (problem -> built -> changed) and the
// project's links and tags. No contact element on the page (r8 D3, R-AP-29): the one contact button is in the developer
// hero. Projects take no comments and no "next to read".
export default async function ProjectPage({ item }: { item: Item }) {
  const locale = localeOfMode(item.mode);
  const c = await getTranslations({ locale, namespace: "content" });
  const names = await labelNames(locale);
  return (
    <article className="item item-project dev-project" {...langAttrs(item.lang, locale)}>
      <DraftBanner item={item} locale={locale} />
      <header className="item-head">
        <p className="meta">
          <span className="type">{c("type.project")}</span>
          <span>{names.category(item.category)}</span>
          <ViewCount mode={item.mode} slug={item.slug} track locale={locale} />
          {item.sample ? <SampleTag locale={locale} /> : null}
        </p>
        <h1 className="page-title">
          {item.title}
        </h1>
        {item.summary ? <p className="lead">{item.summary}</p> : null}
        <ItemExport item={item} />
      </header>

      <ImageSlot item={item} priority reveal />

      <ProjectStory item={item} headingLevel={2} />

      {item.tags.length ? (
        <section className="item-tags" aria-label={c("tags")}>
          <ul className="tags">
            {item.tags.map((tag) => (
              <li key={tag}>
                <AppLink href={modeTagPath(item.mode, tag)}>{tag}</AppLink>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}
