import { GuideHint } from "@/components/guide/Guide";
import { GUIDE_COPY } from "@/components/guide/copy";
import { getTranslations } from "next-intl/server";
import AppLink from "@/components/AppLink";
import Interests from "@/components/philosopher/Interests";
import Masthead from "@/components/philosopher/Masthead";
import { ALL_ARTICLES, ALL_POSTS, BLOG_TITLE } from "@/components/philosopher/copy";
import { leadPiece } from "@/components/philosopher/order";
import SubscribeSlot from "@/components/slots/SubscribeSlot";
import ItemGrid, { SeriesGrid } from "@/components/ui/ItemGrid";
import { philosopherSections } from "@/components/ui/ItemGridSections";
import { LOCALE } from "@/i18n/routing";
import { modeReading, philosopherArticles, philosopherPosts, seriesOf } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";
import "@/styles/philosopher.css";

export async function generateMetadata() {
  const t = await getTranslations({ locale: LOCALE, namespace: "philosopher" });
  return pageMetadata("/philosopher/", t("metaTitle"), t("metaDescription"));
}

// Philosopher home (Yotam: recents first, then general interests). Committed rose: the masthead band carries the
// lead piece, the newest real piece of Jewish philosophy (R2 P2: the Talmud piece never leads; order.ts). Then
// (R6, round 3) three sections, each only its newest three as paper cards (R2) and a link to its full index: the
// blog, the articles, the series. The masthead's piece is not repeated below it. Then the categories as entry
// points (P8; the series have their own section now), then the one newsletter.
export default async function PhilosopherHome() {
  const t = await getTranslations({ locale: LOCALE, namespace: "philosopher" });
  const a = await getTranslations({ locale: LOCALE, namespace: "articles" });
  const lead = leadPiece(modeReading("philosopher"));
  const s = philosopherSections({ posts: philosopherPosts(), articles: philosopherArticles(), series: seriesOf("philosopher") }, lead);
  return (
    <div className="ph-home">
      <Masthead lead={lead} />
      <GuideHint id="philosopher-home" place="mode-home" text={GUIDE_COPY.hints.philosopherHome} />
      {s.posts.shown.length ? (
        <section className="cards-section ph-home-posts" aria-labelledby="ph-posts-h">
          <div className="cards-section-head">
            <h2 className="ph-section-title" id="ph-posts-h">
              {BLOG_TITLE}
            </h2>
            <AppLink href="/philosopher/blog/" className="cards-more">
              {ALL_POSTS}
            </AppLink>
          </div>
          <ItemGrid items={s.posts.shown} look="philosopher" />
        </section>
      ) : null}
      {s.articles.shown.length ? (
        <section className="cards-section ph-home-articles" aria-labelledby="ph-articles-h">
          <div className="cards-section-head">
            <h2 className="ph-section-title" id="ph-articles-h">
              {a("title")}
            </h2>
            <AppLink href="/philosopher/articles/" className="cards-more">
              {ALL_ARTICLES}
            </AppLink>
          </div>
          <ItemGrid items={s.articles.shown} look="philosopher" />
        </section>
      ) : null}
      {s.series.shown.length ? (
        <section className="cards-section ph-home-series" aria-labelledby="ph-series-h">
          <div className="cards-section-head">
            <h2 className="ph-section-title" id="ph-series-h">
              {t("seriesTitle")}
            </h2>
            <AppLink href="/philosopher/series/" className="cards-more">
              {t("allSeries")}
            </AppLink>
          </div>
          <SeriesGrid mode="philosopher" slugs={s.series.shown} look="philosopher" />
        </section>
      ) : null}
      <Interests series={false} />
      <div className="ph-subscribe">
        <SubscribeSlot place="mode-home" returnTo="/philosopher/" />
      </div>
    </div>
  );
}
