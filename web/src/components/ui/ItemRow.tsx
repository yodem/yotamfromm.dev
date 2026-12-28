import { getTranslations } from "next-intl/server";
import AppLink from "@/components/AppLink";
import { langAttrs, LOCALE, type Locale } from "@/i18n/routing";
import { formatDate } from "@/lib/paths";
import { itemPath } from "@/lib/routes";
import type { Item } from "@/lib/schema";
import DraftTag from "./DraftTag";
import SampleTag from "./SampleTag";
import ViewCount from "@/components/engagement/ViewCount";

// One row in a list of things (rows, not identical cards): a type mark (glyph + word, never the glyph alone),
// the title as the link, the date, the summary, the sample tag. `showMode` adds the mode's name for mixed lists.
const GLYPH: Record<Item["type"], string> = {
  post: "M3 13 13 3l2 2L5 15H3z", // a pen: a short post
  article: "M4 2h8l3 3v11H4zM7 7h5M7 10h5M7 13h3", // a page with lines: a paper
  study: "M2 5l7-3 7 3-7 3zM5 7v5c2 2 6 2 8 0V7", // a cap: a study note or degree paper
  project: "M6 4 2 9l4 5M12 4l4 5-4 5", // brackets: a project
};

export default async function ItemRow({
  item,
  headingLevel = 3,
  showMode = false,
  showSummary = true,
  locale = LOCALE,
}: {
  /** the page's language (default Hebrew) */
  locale?: Locale;
  item: Item;
  headingLevel?: 2 | 3 | 4;
  showMode?: boolean;
  showSummary?: boolean;
}) {
  const c = await getTranslations({ locale, namespace: "content" });
  const m = await getTranslations({ locale, namespace: "modes" });
  const H = `h${headingLevel}` as "h2" | "h3" | "h4";
  return (
    <article className="item-row" data-type={item.type}>
      <p className="item-row-type">
        <svg className="item-row-glyph" viewBox="0 0 18 18" aria-hidden="true" focusable="false">
          <path d={GLYPH[item.type]} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
        <span>{c(`type.${item.type}`)}</span>
        {showMode ? <span className="item-row-mode">{m(item.mode)}</span> : null}
      </p>
      <H className="item-row-title" {...langAttrs(item.lang, locale)}>
        <AppLink href={itemPath(item)}>{item.title}</AppLink>
      </H>
      <p className="item-row-meta">
        {item.type !== "project" && item.publishedAt ? <time dateTime={item.publishedAt}>{formatDate(item.publishedAt, locale)}</time> : null}
        <ViewCount mode={item.mode} slug={item.slug} locale={locale} />
        {item.sample ? <SampleTag locale={locale} /> : null}
        <DraftTag item={item} locale={locale} />
      </p>
      {showSummary && item.summary ? <p className="item-row-summary" {...langAttrs(item.lang, locale)}>{item.summary}</p> : null}
    </article>
  );
}
