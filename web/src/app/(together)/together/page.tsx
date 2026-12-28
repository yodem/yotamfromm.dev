import { GuideHint } from "@/components/guide/Guide";
import { GUIDE_COPY } from "@/components/guide/copy";
import { getTranslations } from "next-intl/server";
import AppLink from "@/components/AppLink";
import SubscribeSlot from "@/components/slots/SubscribeSlot";
import ItemGrid, { SeriesGrid } from "@/components/ui/ItemGrid";
import { togetherSections } from "@/components/ui/ItemGridSections";
import { LOCALE } from "@/i18n/routing";
import { seriesOf, togetherPosts } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";
import "@/styles/together.css";

export async function generateMetadata() {
  const t = await getTranslations({ locale: LOCALE, namespace: "together" });
  return pageMetadata("/together/", t("metaTitle"), t("metaDescription"));
}

// יחד: the title and lead (R3: the name no longer comes from Ecclesiastes 7:18, so the note naming the
// verse as its source is gone), then (R6, round 3) only the newest three posts
// and the three most recently active series, as cards that are both editor and paper (R2), each section with a link
// to its full index; then the newsletter. R2 S8: no sample run or other example on the page.
export default async function TogetherHome() {
  const t = await getTranslations({ locale: LOCALE, namespace: "together" });
  const c = await getTranslations({ locale: LOCALE, namespace: "content" });
  const s = togetherSections({ posts: togetherPosts(), series: seriesOf("together") });
  return (
    <div className="bt-home">
      <header className="bt-hero">
        <h1 className="bt-title">{t("title")}</h1>
        <p className="bt-lead">{t("lead")}</p>
      </header>
      <GuideHint id="together-home" place="mode-home" text={GUIDE_COPY.hints.togetherHome} />

      <section className="cards-section bt-section" aria-labelledby="posts-h">
        <div className="cards-section-head">
          <h2 className="bt-section-title" id="posts-h">
            {t("postsTitle")}
          </h2>
          {s.posts.total ? (
            <AppLink href="/together/posts/" className="cards-more">
              {t("allPosts")}
            </AppLink>
          ) : null}
        </div>
        {s.posts.shown.length ? <ItemGrid items={s.posts.shown} look="together" /> : <p className="hint">{c("empty")}</p>}
      </section>

      {s.series.shown.length ? (
        <section className="cards-section bt-section" aria-labelledby="series-h">
          <div className="cards-section-head">
            <h2 className="bt-section-title" id="series-h">
              {t("seriesTitle")}
            </h2>
            <AppLink href="/together/series/" className="cards-more">
              {t("allSeries")}
            </AppLink>
          </div>
          <SeriesGrid mode="together" slugs={s.series.shown} look="together" />
        </section>
      ) : null}

      <SubscribeSlot place="mode-home" returnTo="/together/" />
    </div>
  );
}
