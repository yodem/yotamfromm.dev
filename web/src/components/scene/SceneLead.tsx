import { getTranslations } from "next-intl/server";
import AppLink from "@/components/AppLink";
import ViewCount from "@/components/engagement/ViewCount";
import { DraftTag, SampleTag } from "@/components/ui";
import { cardSummary } from "@/components/ui/Card";
import { langAttrs, localeOfMode } from "@/i18n/routing";
import { createdOf, readerDate } from "@/lib/created";
import type { Mode } from "@/lib/modes";
import { readingMinutes } from "@/lib/paths";
import { itemPath } from "@/lib/routes";
import type { Item } from "@/lib/schema";

/** The mode's newest piece, in its opener: title, opening lines, type, date and reading time, and one way in. */
export default async function SceneLead({ item, mode, cta, opening }: { item: Item; mode: Mode; cta: string; opening?: string }) {
  const locale = localeOfMode(mode);
  const c = await getTranslations({ locale, namespace: "content" });
  const own = langAttrs(item.lang, locale);
  const id = `scene-lead-${mode}`;
  const day = readerDate(createdOf(item), item.createdApprox, locale);
  return (
    <article className="scene-lead" aria-labelledby={id}>
      <h2 className="scene-lead-title" id={id} {...own}>
        {item.title}
      </h2>
      <p className="scene-lead-opening" {...own}>
        {opening || cardSummary(item)}
      </p>
      <p className="scene-lead-meta">
        <span className="read-type">{c(`type.${item.type}`)}</span>
        <time dateTime={day.dateTime}>{day.text}</time>
        <span>{c("readingTime", { count: readingMinutes(item.body) })}</span>
        <ViewCount mode={item.mode} slug={item.slug} locale={locale} />
        {item.sample ? <SampleTag locale={locale} /> : null}
        <DraftTag item={item} locale={locale} />
      </p>
      <p className="scene-lead-go">
        <AppLink href={itemPath(item)} className="btn scene-cta" aria-describedby={id}>
          {cta}
          <svg className="scene-cta-arrow" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            <path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </AppLink>
      </p>
    </article>
  );
}
