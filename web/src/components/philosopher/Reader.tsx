import { getTranslations } from "next-intl/server";
import AppLink from "@/components/AppLink";
import Html from "@/components/Html";
import { labelNames } from "@/components/labels";
import CommentsSlot from "@/components/slots/CommentsSlot";
import ImageSlot from "@/components/slots/ImageSlot";
import ItemExport from "@/components/export/ItemExport";
import ItemShare from "@/components/share/ItemShare";
import ShareEnd from "@/components/share/ShareEnd";
import { LinkedFrom } from "@/components/ItemPage";
import ArticleEndHint from "@/components/guide/ArticleEndHint";
import SubscribeSlot from "@/components/slots/SubscribeSlot";
import { DraftBanner, SampleTag } from "@/components/ui";
import { LOCALE } from "@/i18n/routing";
import { nextToRead } from "@/lib/content";
import { readerDate } from "@/lib/created";
import { renderMarkdown } from "@/lib/markdown";
import { readingMinutes } from "@/lib/paths";
import { categoryPath, itemPath, seriesPath, modeTagPath } from "@/lib/routes";
import type { Item } from "@/lib/schema";
import Band from "./Band";
import Rows from "./Rows";
import { shapeBody } from "./body";
import ChapterNav from "./ChapterNav";
import { CONTENTS, NEXT_READING, chapterCount, chapterTime } from "./copy";
import "@/styles/reading.css";
import "@/styles/philosopher.css";
import "./reader.css";
import ViewCount from "@/components/engagement/ViewCount";
import { gaArticleAttrs } from "@/lib/analytics/article-attrs";
import ReadProgress from "@/components/engagement/ReadProgress";

// A Philosopher post or article in Read mode. Order (design doc): the rose head band (title, then type, date and
// reading time) -> the trail (category, series and part) -> the image, 21:9, which settles in once (the surface's
// signature moment) -> the abstract (articles) -> the body in the scene's reading face. r6 G10: the layout spans the
// cover's width. On >= 80rem the chapter contents (the body's own headings, P4) sit in the inline-start (right) column
// and the aside (the footnotes as glosses, then next to read: series, then category) in the inline-end (left) one;
// from 64rem the aside sits beside the body. -> tags -> end of reading: comments, then the one newsletter (and next
// to read when the piece has chapters: the side columns are too narrow for its cards then).
// r9 P3: the abstract sits with the cover in one opener (beside it on wide screens), so the first body line reaches
// the first viewport.
// r8 P1: the end of reading is one full-width column, comments first and the newsletter under them, never a side
// column. r8 P2: with chapters, the next reading sits in the chapters column under the chapter list (a compact list,
// sticky with it on desktop; reader.css); without chapters it keeps the aside's cards.
export default async function Reader({ item }: { item: Item }) {
  const c = await getTranslations({ locale: LOCALE, namespace: "content" });
  const names = await labelNames();
  const published = readerDate(item.publishedAt, item.createdApprox);
  const body = shapeBody(await renderMarkdown(item.body, "he"), item.title);
  const cat = categoryPath(item.mode, item.category);
  const ser = item.series ? seriesPath(item.mode, item.series.slug) : undefined;
  const next = nextToRead(item);
  // With chapters the side columns are narrow (about 13rem at 1440), so next reading becomes a compact list under the
  // chapter list, in the same column; without chapters it fills the aside beside the body as cards.
  const chaptered = body.chapters.length >= 2;
  const nextCards = next.length ? (
    <section className="read-next" aria-labelledby="next-h">
      <h2 id="next-h">{c("nextToRead")}</h2>
      <Rows items={next} />
    </section>
  ) : null;
  const nextList = next.length ? (
    <section className="read-next ph-next" aria-labelledby="next-h">
      <h2 className="read-margin-title" id="next-h">
        {NEXT_READING}
      </h2>
      <ol className="ph-next-list">
        {next.map((n) => (
          <li key={n.slug}>
            <AppLink href={itemPath(n)}>{n.title}</AppLink>
            <span className="ph-chapter-time">{c("readingTime", { count: readingMinutes(n.body) })}</span>
          </li>
        ))}
      </ol>
    </section>
  ) : null;
  return (
    <article className={`read read-ph read-${item.type}`} aria-labelledby="read-title" {...gaArticleAttrs(item)}>
      <DraftBanner item={item} />
      <Band as="header" className="read-head">
        <div className="read-opener read-figure">
          <div className="read-cover ph-reveal">
            <ImageSlot item={item} priority className="read-image" />
          </div>
          <div className="read-opener-text">
            <h1 className="read-title" id="read-title">
              {item.title}
            </h1>
            <p className="read-meta">
              <span className="read-type">{c(`type.${item.type}`)}</span>
              <span>
                {c("published")} <time dateTime={published.dateTime}>{published.text}</time>
              </span>
              <span>{c("readingTime", { count: readingMinutes(item.body) })}</span>
              <ViewCount mode={item.mode} slug={item.slug} track />
              {item.sample ? <SampleTag /> : null}
            </p>
            {item.abstract ? (
              <section className="read-abstract" aria-labelledby="abstract-h">
                <h2 id="abstract-h">{c("abstract")}</h2>
                <p>{item.abstract}</p>
              </section>
            ) : null}
          </div>
        </div>
      </Band>
      <div className="read-subhead">
        <p className="read-trail">
          <span>
            {c("category")}: {cat ? <AppLink href={cat}>{names.category(item.category)}</AppLink> : names.category(item.category)}
          </span>
          {item.series ? (
            <span>
              {c("series")}: {ser ? <AppLink href={ser}>{names.series(item.series.slug)}</AppLink> : names.series(item.series.slug)}
              {" · "}
              {c("seriesPart", { n: item.series.order })}
            </span>
          ) : null}
        </p>
        <div className="read-opener-foot">
          <ItemExport item={item} />
          <ItemShare item={item} />
        </div>
      </div>

      <div className="read-layout">
        {chaptered ? (
          <div className="ph-contents-col">
            <ChapterNav chapters={body.chapters} title={CONTENTS} times={body.chapters.map((ch) => chapterTime(ch.minutes))} fold={item.type === "article"} count={chapterCount(body.chapters.length)} />
            {nextList}
          </div>
        ) : null}

        <div className="read-main">
          <Html html={body.html} className="prose read-body" />
          <ReadProgress key={item.mode + "/" + item.slug} />
          {item.tags.length ? (
            <section className="read-tags" aria-label={c("tags")}>
              <ul className="tags">
                {item.tags.map((tag) => (
                  <li key={tag}>
                    <AppLink href={modeTagPath(item.mode, tag)}>{tag}</AppLink>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        {body.notes || (next.length && !chaptered) ? (
          <div className="read-aside">
            {body.notes ? <Html html={body.notes} className="read-glosses" /> : null}
            {!chaptered ? nextCards : null}
          </div>
        ) : null}
      </div>

      <footer className="read-end">
        <ShareEnd item={item} />
        <CommentsSlot item={item} />
        <ArticleEndHint item={item} />
        <LinkedFrom item={item} locale={LOCALE} />
        <SubscribeSlot place="end-of-reading" returnTo={itemPath(item)} />
      </footer>
    </article>
  );
}
