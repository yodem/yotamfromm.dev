import { getTranslations } from "next-intl/server";
import Html from "@/components/Html";
import { labelNames } from "@/components/labels";
import { TransitionLink } from "@/components/motion";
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
import { itemPath, seriesPath } from "@/lib/routes";
import type { Item } from "@/lib/schema";
import { NEXT_PART, SERIES_DONE, SERIES_PAGE } from "./copy";
import PartMark from "./PartMark";
import TagList from "./TagList";
import { placeInSeries } from "./series";
import ViewCount from "@/components/engagement/ViewCount";
import ItemGrid from "@/components/ui/ItemGrid";
import ChapterNav from "@/components/philosopher/ChapterNav";
import { shapeBody } from "@/components/philosopher/body";
import { CONTENTS, chapterTime } from "@/components/philosopher/copy";
import "@/styles/reading.css";
import "@/styles/philosopher.css";
import "@/styles/together.css";
import { gaArticleAttrs } from "@/lib/analytics/article-attrs";
import ReadProgress from "@/components/engagement/ReadProgress";

// One יחד post in Read mode (r6 G22): the philosopher blog's reading style, not a file. The head (title, lead, meta
// and series place) under a rose-to-teal gradient spine (the only developer accent left: colour, not format) -> the
// image, 21:9, settling in once -> the reading layout, which spans the cover's width (G10): the chapter contents in the
// inline-start column, the abstract, the justified body (verse and code islands styled in together.css) and the tags
// in the body column, the footnotes as glosses and the next part of the series (or next to read when the post is in
// no series) in the aside -> end of reading: comments, then the one newsletter (and next to read, for a post with
// chapters, whose side columns are too narrow for cards).
export default async function TogetherPost({ item }: { item: Item }) {
  const c = await getTranslations({ locale: LOCALE, namespace: "content" });
  const names = await labelNames();
  const published = readerDate(item.publishedAt, item.createdApprox);
  const body = shapeBody(await renderMarkdown(item.body, "he"), item.title);
  const place = placeInSeries(item);
  const ser = item.series ? seriesPath(item.mode, item.series.slug) : undefined;
  const nextPart = place && place.n < place.m ? place.parts[place.n] : undefined;
  const others = place ? [] : nextToRead(item);
  const hasNext = Boolean(place) || others.length > 0;
  // With chapters the side columns are narrow, so the next part (or next to read) moves to the end of reading.
  const chaptered = body.chapters.length >= 2;
  const nextSection = place ? (
    <section className="read-next bt-next" aria-labelledby="bt-next-h">
      <h2 id="bt-next-h">{NEXT_PART}</h2>
      {nextPart ? <ItemGrid items={[nextPart]} look="together" /> : <p className="bt-next-done">{SERIES_DONE}</p>}
      {ser ? (
        <p className="bt-next-series">
          <TransitionLink href={ser}>{SERIES_PAGE}</TransitionLink>
        </p>
      ) : null}
    </section>
  ) : others.length ? (
    <section className="read-next bt-next" aria-labelledby="bt-next-h">
      <h2 id="bt-next-h">{c("nextToRead")}</h2>
      <ItemGrid items={others} look="together" />
    </section>
  ) : null;
  return (
    <article className="read read-together bt-post" aria-labelledby="read-title" {...gaArticleAttrs(item)}>
      <DraftBanner item={item} />
      <header className="bt-read-head read-opener read-figure">
        <div className="read-cover">
          <ImageSlot item={item} priority reveal className="read-image bt-post-image" />
        </div>
        <div className="read-opener-text">
        <h1 className="read-title bt-post-title" id="read-title">
          {item.title}
        </h1>
        {item.summary ? <p className="bt-post-lead">{item.summary}</p> : null}
        <p className="read-meta">
          <span>
            {c("published")} <time dateTime={published.dateTime}>{published.text}</time>
          </span>
          <span>{c("readingTime", { count: readingMinutes(item.body) })}</span>
          <ViewCount mode={item.mode} slug={item.slug} track />
          {item.sample ? <SampleTag /> : null}
        </p>
        <div className="read-opener-foot">
          {place && ser ? (
            <p className="bt-post-series">
              {c("seriesPartOf", { n: item.series?.order ?? place.n })}{" "}
              <TransitionLink href={ser}>{names.series(item.series!.slug)}</TransitionLink>
            </p>
          ) : null}
          <ItemExport item={item} />
          <ItemShare item={item} />
        </div>
        </div>
      </header>

      <div className="read-layout">
        {chaptered ? (
          <ChapterNav chapters={body.chapters} title={CONTENTS} times={body.chapters.map((ch) => chapterTime(ch.minutes))} />
        ) : null}

        <div className="read-main">
          {item.abstract ? (
            <section className="read-abstract bt-abstract" aria-labelledby="abstract-h">
              <h2 id="abstract-h">{c("abstract")}</h2>
              <p>{item.abstract}</p>
            </section>
          ) : null}
          <Html html={body.html} className="prose read-body bt-prose" />
          <ReadProgress key={item.mode + "/" + item.slug} />
          <TagList tags={item.tags} />
        </div>

        {body.notes || (hasNext && !chaptered) ? (
          <div className="read-aside">
            {body.notes ? <Html html={body.notes} className="read-glosses" /> : null}
            {!chaptered ? nextSection : null}
          </div>
        ) : null}
      </div>

      <footer className="read-end">
        <ShareEnd item={item} />
        <CommentsSlot item={item} />
        <ArticleEndHint item={item} />
        <LinkedFrom item={item} locale={LOCALE} />
        <SubscribeSlot place="end-of-reading" returnTo={itemPath(item)} />
        {chaptered ? nextSection : null}
      </footer>
    </article>
  );
}
