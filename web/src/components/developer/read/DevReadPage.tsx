import { getTranslations } from "next-intl/server";
import AppLink from "@/components/AppLink";
import Html from "@/components/Html";
import ItemList from "@/components/ItemList";
import { labelNames } from "@/components/labels";
import ViewCount from "@/components/engagement/ViewCount";
import ItemExport from "@/components/export/ItemExport";
import ItemShare from "@/components/share/ItemShare";
import ShareEnd from "@/components/share/ShareEnd";
import ArticleEndHint from "@/components/guide/ArticleEndHint";
import { CHARACTER } from "@/components/guide/character-manifest";
import { guideModeOfPath, hintPose } from "@/components/guide/characters";
import CommentsSlot from "@/components/slots/CommentsSlot";
import ImageSlot from "@/components/slots/ImageSlot";
import SubscribeSlot from "@/components/slots/SubscribeSlot";
import DraftBanner from "@/components/ui/DraftBanner";
import { langAttrs, localeOfMode } from "@/i18n/routing";
import { developerSeriesPath } from "@/lib/agents/dev-series";
import { createdOf, publishedReader, readerDate } from "@/lib/created";
import { nextToRead } from "@/lib/content";
import { LinkedFrom } from "@/components/ItemPage";
import { renderMarkdown } from "@/lib/markdown";
import { readingMinutes } from "@/lib/paths";
import { categoryPath, itemPath, modeTagPath, seriesPath } from "@/lib/routes";
import type { Item } from "@/lib/schema";
import { outcomeOf } from "../data";
import CodeCopy from "./CodeCopy";
import { READ } from "./copy";
import ReadingContents from "./ReadingContents";
import { shapeDevBody } from "./shape";
import "./dev-read.css";
import { gaArticleAttrs } from "@/lib/analytics/article-attrs";
import ReadProgress from "@/components/engagement/ReadProgress";

const LINK_LINE = /^\s*[-*]\s+\[([^\]]+)\]\(((?:https?:\/\/|\/)[^)\s]+)\)\s*$/;
const ARTICLE_ID = "dr-article";

// One developer post or project, direction B "article and sidebar" (r12): a large title area (title, standfirst, the
// author line with the guide character, date, read time and the category) beside the cover; then the article and a
// sticky sidebar that holds the contents card, the "copy to your agent" card and a small post-info card. On a phone the
// sidebar becomes a sticky "Contents" bar above the article, and the two cards follow the article.
// Posts end with the guide's hint, comments, next to read and the newsletter; projects end with their links.
export default async function DevReadPage({ item }: { item: Item }) {
  const locale = localeOfMode(item.mode);
  const c = await getTranslations({ locale, namespace: "content" });
  const d = await getTranslations({ locale, namespace: "developer" });
  const names = await labelNames(locale);
  const isProject = item.type === "project";
  // A post shows its publication date. A project page shows when it was created and, because it is the tool's current
  // state, when it was last brought up to date (Yotam, 2026-11-04).
  const published = publishedReader(item, locale);
  const dates = isProject
    ? [
        { label: c("created"), ...readerDate(createdOf(item), item.createdApprox, locale) },
        { label: c("updated"), ...(item.updatedAt ? readerDate(item.updatedAt, false, locale) : publishedReader(item, locale)) },
      ]
    : [{ label: READ.published, ...published }];

  // a project's bullet links (code, live site) leave the body and sit in the project-info card
  const links: { label: string; href: string }[] = [];
  const markdown = isProject
    ? item.body
        .split("\n")
        .filter((line) => {
          const m = line.match(LINK_LINE);
          if (m) links.push({ label: m[1], href: m[2] });
          return !m;
        })
        .join("\n")
    : item.body;
  const body = shapeDevBody(await renderMarkdown(markdown, item.lang), item.title, READ.anchor);

  const cat = categoryPath(item.mode, item.category);
  const ser = item.series ? (seriesPath(item.mode, item.series.slug) ?? developerSeriesPath(item.series.slug)) : undefined;
  const next = isProject ? [] : nextToRead(item);
  const minutes = readingMinutes(item.body);
  const outcome = isProject ? outcomeOf(item) : undefined;
  // the guide character of this page's mode, chosen by characters.ts (the one place that maps a mode to a pose)
  const face = CHARACTER[hintPose(guideModeOfPath(itemPath(item)))];
  const kind = isProject ? "project" : "post";
  const hasContents = body.chapters.length >= 2;
  // an item not yet rewritten in English says its own language on the article; the chrome inside it stays English
  const text = langAttrs(item.lang, locale);
  const chrome = item.lang !== locale ? { lang: locale, dir: "ltr" as const } : {};

  return (
    <article className={`item item-${item.type} dr`} data-has-contents={hasContents ? "true" : undefined} {...text} {...gaArticleAttrs(item)}>
      <DraftBanner item={item} locale={locale} />

      <header className="item-head dr-head">
        <div className="dr-head-text">
          <p className="dr-chips" {...chrome}>
            {cat ? (
              <AppLink href={cat} className="dr-chip">
                {names.category(item.category)}
              </AppLink>
            ) : (
              <span className="dr-chip">{names.category(item.category)}</span>
            )}
            {item.series ? (
              ser ? (
                <AppLink href={ser} className="dr-chip dr-chip-quiet">
                  {READ.seriesPart(names.series(item.series.slug), item.series.order)}
                </AppLink>
              ) : (
                <span className="dr-chip dr-chip-quiet">{READ.seriesPart(names.series(item.series.slug), item.series.order)}</span>
              )
            ) : null}
            {outcome ? (
              <span className="dr-chip dr-chip-quiet" data-outcome={outcome}>
                {d(`ui.outcome.${outcome}`)}
              </span>
            ) : null}
          </p>
          <h1 className="page-title dr-title">
            {item.title}
          </h1>
          {item.summary ? (
            <p className="dr-standfirst">
              {item.summary}
            </p>
          ) : null}
          <div className="dr-byline" {...chrome}>
            {face ? <img className="dr-avatar" src={face.src} alt="" width={face.width} height={face.height} decoding="async" /> : null}
            <div className="dr-byline-text">
              <p className="dr-author">{READ.author}</p>
              <p className="meta">
                <span className="type">{c(`type.${item.type}`)}</span>
                {dates.map((d) => (
                  <time key={d.label} dateTime={d.dateTime}>
                    {isProject ? `${d.label} ` : ""}
                    {d.text}
                  </time>
                ))}
                <span>{c("readingTime", { count: minutes })}</span>
                <ViewCount mode={item.mode} slug={item.slug} track locale={locale} />
              </p>
            </div>
          </div>
        </div>
        <ImageSlot item={item} priority className="dr-cover" />
      </header>

      {hasContents ? (
        <div className="dr-bar-wrap" {...chrome}>
          <ReadingContents chapters={body.chapters} articleId={ARTICLE_ID} variant="bar" />
        </div>
      ) : null}

      <div className="dr-layout">
        <div className="dr-main" id={ARTICLE_ID}>
          <Html html={body.html} className="prose item-body dr-body" />
          <ReadProgress key={item.mode + "/" + item.slug} />
          <CodeCopy rootId={ARTICLE_ID} />

          {item.tags.length ? (
            <section className="item-tags dr-tags" aria-label={c("tags")} {...chrome}>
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

        <aside className="dr-side" aria-label={READ.side[kind]} {...chrome}>
          {hasContents ? <ReadingContents chapters={body.chapters} articleId={ARTICLE_ID} variant="card" /> : null}

          <div className="dr-card dr-agent">
            <ItemExport item={item} />
            <ItemShare item={item} />
          </div>

          <section className="dr-card dr-info" aria-labelledby="dr-info-h">
            <h2 className="dr-card-title" id="dr-info-h">
              {READ.info[kind]}
            </h2>
            <dl className="dr-info-list">
              {dates.map((d) => (
                <div key={d.label}>
                  <dt>{d.label}</dt>
                  <dd>
                    <time dateTime={d.dateTime}>{d.text}</time>
                  </dd>
                </div>
              ))}
              <div>
                <dt>{READ.readTime}</dt>
                <dd>{READ.minutes(minutes)}</dd>
              </div>
              <div>
                <dt>{READ.category}</dt>
                <dd>{cat ? <AppLink href={cat}>{names.category(item.category)}</AppLink> : names.category(item.category)}</dd>
              </div>
              {item.series ? (
                <div>
                  <dt>{READ.series}</dt>
                  <dd>
                    {ser ? <AppLink href={ser}>{READ.seriesPart(names.series(item.series.slug), item.series.order)}</AppLink> : READ.seriesPart(names.series(item.series.slug), item.series.order)}
                  </dd>
                </div>
              ) : null}
              {outcome ? (
                <div>
                  <dt>{READ.outcome}</dt>
                  <dd>{d(`ui.outcome.${outcome}`)}</dd>
                </div>
              ) : null}
              {item.tags.length ? (
                <div className="dr-info-tags">
                  <dt>{READ.tags}</dt>
                  <dd>
                    <ul className="dr-info-chips">
                      {item.tags.map((tag) => (
                        <li key={tag}>
                          <AppLink href={modeTagPath(item.mode, tag)}>{tag}</AppLink>
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              ) : null}
            </dl>
            {links.length ? (
              <ul className="dev-links dr-links" aria-label={READ.links}>
                {links.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} rel="noopener noreferrer">
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        </aside>
      </div>

      {isProject ? null : (
        <footer className="end-of-reading dr-end" {...chrome}>
          <ShareEnd item={item} />
          <ArticleEndHint item={item} subscribe />
          <CommentsSlot item={item} />
          <LinkedFrom item={item} locale={locale} />
          {next.length ? (
            <section className="dr-next" aria-labelledby="next-h">
              <h2 id="next-h">{c("nextToRead")}</h2>
              <ItemList items={next} showType locale={locale} />
            </section>
          ) : null}
          <SubscribeSlot place="end-of-reading" returnTo={itemPath(item)} locale={locale} />
        </footer>
      )}
    </article>
  );
}
