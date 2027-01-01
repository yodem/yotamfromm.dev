import { getTranslations } from "next-intl/server";
import { langAttrs, localeOfMode, type Locale } from "@/i18n/routing";
import { nextToRead } from "@/lib/content";
import { createdOf, publishedReader, readerDate } from "@/lib/created";
import { backlinksOf } from "@/lib/graph";
import { renderMarkdown } from "@/lib/markdown";
import { readingMinutes } from "@/lib/paths";
import { categoryPath, itemPath, seriesPath, modeTagPath } from "@/lib/routes";
import type { Item } from "@/lib/schema";
import AppLink from "./AppLink";
import Html from "./Html";
import DraftBanner from "./ui/DraftBanner";
import ItemList from "./ItemList";
import { labelNames } from "./labels";
import CommentsSlot from "./slots/CommentsSlot";
import ImageSlot from "./slots/ImageSlot";
import SubscribeSlot from "./slots/SubscribeSlot";
import ViewCount from "@/components/engagement/ViewCount";
import ItemExport from "@/components/export/ItemExport";
import ChapterNav from "@/components/philosopher/ChapterNav";
import { shapeBody } from "@/components/philosopher/body";
import { chapterTimeOf, contentsOf } from "@/components/philosopher/copy";
import { developerSeriesPath } from "@/lib/agents/dev-series";
import ArticleEndHint from "@/components/guide/ArticleEndHint";
import { gaArticleAttrs } from "@/lib/analytics/article-attrs";
import ReadProgress from "@/components/engagement/ReadProgress";
import "@/styles/reading.css";

const LINKED_FROM = { he: "מקושר מ", en: "Linked from" } as const;

/** "Linked from": the items whose body links here (build-time graph, lib/graph.ts); nothing when there are none. */
export function LinkedFrom({ item, locale }: { item: Item; locale: Locale }) {
  const from = backlinksOf(item);
  if (!from.length) return null;
  return (
    <section className="linked-from" aria-labelledby="linked-from-h">
      <h2 id="linked-from-h">{LINKED_FROM[locale]}</h2>
      <ul>
        {from.map((i) => (
          <li key={`${i.mode}/${i.slug}`}>
            <AppLink href={itemPath(i)}>{i.title}</AppLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

// One post, article or project. Reading order (design doc): title -> image -> abstract (articles) -> body ->
// end of reading: comments (together, philosopher), next to read, subscribe. Projects end with a quiet contact line.
export default async function ItemPage({ item }: { item: Item }) {
  const locale = localeOfMode(item.mode);
  const c = await getTranslations({ locale, namespace: "content" });
  const d = await getTranslations({ locale, namespace: "developer" });
  const names = await labelNames(locale);
  const body = shapeBody(await renderMarkdown(item.body, item.lang), item.title);
  const html = body.notes ? `${body.html}\n${body.notes}` : body.html;
  const cat = categoryPath(item.mode, item.category);
  const ser = item.series ? (seriesPath(item.mode, item.series.slug) ?? developerSeriesPath(item.series.slug)) : undefined;
  const next = item.type === "project" ? [] : nextToRead(item);
  const published = publishedReader(item, locale);
  // a project page shows when it was created and when it was last brought up to date
  const created = readerDate(createdOf(item), item.createdApprox, locale);
  const updated = (item.updatedAt ? readerDate(item.updatedAt, false, locale) : publishedReader(item, locale));
  return (
    // An item written in another language than its section's (a Hebrew developer item) says so on its own article.
    // data-ga-* is the page context GA4 events read at send time (lib/analytics/ga-events.ts); a draft sends nothing.
    <article
      className={`item item-${item.type}`}
      {...langAttrs(item.lang, locale)}
      {...gaArticleAttrs(item)}
    >
      <DraftBanner item={item} locale={locale} />
      <header className="item-head read-opener">
        <div className="read-cover">
          <ImageSlot item={item} priority />
        </div>
        <div className="read-opener-text">
        <h1 className="page-title">{item.title}</h1>
        <p className="meta">
          <span className="type">{c(`type.${item.type}`)}</span>
          {item.type !== "project" ? (
            <>
              <span>
                {c("published")} <time dateTime={published.dateTime}>{published.text}</time>
              </span>
              <span>{c("readingTime", { count: readingMinutes(item.body) })}</span>
            </>
          ) : (
            <>
              <span>
                {c("created")} <time dateTime={created.dateTime}>{created.text}</time>
              </span>
              <span>
                {c("updated")} <time dateTime={updated.dateTime}>{updated.text}</time>
              </span>
            </>
          )}
          <ViewCount mode={item.mode} slug={item.slug} track locale={locale} />
          {item.sample ? <span className="chip-sample">{c("sample")}</span> : null}
        </p>
        <p className="meta">
          <span>
            {c("category")}: {cat ? <AppLink href={cat}>{names.category(item.category)}</AppLink> : names.category(item.category)}
          </span>
          {item.series ? (
            <span>
              {c("series")}: {ser ? <AppLink href={ser}>{names.series(item.series.slug)}</AppLink> : names.series(item.series.slug)} ·{" "}
              {c("seriesPart", { n: item.series.order })}
            </span>
          ) : null}
        </p>
        <ItemExport item={item} />
        {item.abstract ? (
          <section className="abstract" aria-labelledby="abstract-h">
            <h2 id="abstract-h">{c("abstract")}</h2>
            <p>{item.abstract}</p>
          </section>
        ) : null}
        </div>
      </header>

      <Html html={html} className="prose item-body" />
      <ReadProgress key={item.mode + "/" + item.slug} />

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

      <footer className="end-of-reading">
        <div className="item-side">
          {body.chapters.length >= 2 ? (
            <ChapterNav chapters={body.chapters} title={contentsOf(locale)} times={body.chapters.map((ch) => chapterTimeOf(locale, ch.minutes))} />
          ) : null}
        </div>
        <ArticleEndHint item={item} subscribe={item.type !== "project"} />
        <CommentsSlot item={item} />
        <LinkedFrom item={item} locale={locale} />
        {next.length ? (
          <section aria-labelledby="next-h">
            <h2 id="next-h">{c("nextToRead")}</h2>
            <ItemList items={next} showType locale={locale} />
          </section>
        ) : null}
        {item.type === "project" ? (
          <p className="contact-line">
            {d("contactLine")} <AppLink href="/contact/">{d("contactLink")}</AppLink>
          </p>
        ) : (
          <SubscribeSlot place="end-of-reading" returnTo={itemPath(item)} locale={locale} />
        )}
      </footer>
    </article>
  );
}
