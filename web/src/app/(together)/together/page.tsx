import { getTranslations } from "next-intl/server";
import AppLink from "@/components/AppLink";
import SceneHead from "@/components/scene/SceneHead";
import SceneLead from "@/components/scene/SceneLead";
import SubscribeSlot from "@/components/slots/SubscribeSlot";
import ItemGrid, { SeriesGrid } from "@/components/ui/ItemGrid";
import { newestFirst, togetherSections } from "@/components/ui/ItemGridSections";
import { LOCALE } from "@/i18n/routing";
import { seriesOf, togetherPosts } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";
import "@/styles/together.css";

export async function generateMetadata() {
  const t = await getTranslations({ locale: LOCALE, namespace: "together" });
  return pageMetadata("/together/", t("metaTitle"), t("metaDescription"));
}

// יחד: the opener (both characters, the lamp's side with the title and the night's side with the newest post), then (R6,
// round 3) the next three posts, and last one row: the three most recently active series beside the newsletter. Each
// section links to its full index. R2 S8: no sample run or other example on the page.
export default async function TogetherHome() {
  const t = await getTranslations({ locale: LOCALE, namespace: "together" });
  const c = await getTranslations({ locale: LOCALE, namespace: "content" });
  const posts = togetherPosts();
  const lead = newestFirst(posts)[0];
  const s = togetherSections({ posts, series: seriesOf("together") }, lead);
  return (
    <div className="bt-home">
      <SceneHead
        mode="together"
        size="home"
        id="bt-title"
        title={t("title")}
        intro={t("lead")}
        lead={lead ? <SceneLead item={lead} mode="together" cta={t("readNewest")} /> : null}
      />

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

      <div className="pair">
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
    </div>
  );
}
