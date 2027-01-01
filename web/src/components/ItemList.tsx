import { getTranslations } from "next-intl/server";
import { langAttrs, LOCALE, type Locale } from "@/i18n/routing";
import { createdOf, readerDate } from "@/lib/created";
import { itemPath } from "@/lib/routes";
import type { Item } from "@/lib/schema";
import AppLink from "./AppLink";
import ImageSlot from "./slots/ImageSlot";
import DraftTag from "./ui/DraftTag";
import ViewCount from "@/components/engagement/ViewCount";

// A plain list of items: title (link), type, date, summary, the sample label. Time-ordered by the caller.
export default async function ItemList({
  items,
  showType = false,
  headingLevel = 3,
  locale = LOCALE,
}: {
  items: Item[];
  showType?: boolean;
  headingLevel?: 2 | 3;
  /** the page's language (default Hebrew; the developer pages pass "en") */
  locale?: Locale;
}) {
  const c = await getTranslations({ locale, namespace: "content" });
  if (!items.length) return <p className="hint">{c("empty")}</p>;
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <ul className="rows">
      {items.map((i) => {
        const day = readerDate(createdOf(i), i.createdApprox, locale);
        return (
          <li key={`${i.mode}/${i.slug}`} className="row">
            <H className="row-title" {...langAttrs(i.lang, locale)}>
              <AppLink href={itemPath(i)}>{i.title}</AppLink>
            </H>
            <p className="meta">
              {showType ? <span className="type">{c(`type.${i.type}`)}</span> : null}
              <time dateTime={day.dateTime}>{day.text}</time>
              <ViewCount mode={i.mode} slug={i.slug} locale={locale} />
              {i.sample ? <span className="chip-sample">{c("sample")}</span> : null}
              <DraftTag item={i} locale={locale} />
            </p>
            {i.summary ? <p className="row-summary" {...langAttrs(i.lang, locale)}>{i.summary}</p> : null}
            {/* A1: each listing shows its item's cover (decoration here: the title is the link). */}
            <div className="row-cover" aria-hidden="true">
              <ImageSlot item={i} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
