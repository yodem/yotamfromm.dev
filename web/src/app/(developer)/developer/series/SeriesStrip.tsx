import { getTranslations } from "next-intl/server";
import AppLink from "@/components/AppLink";
import { labelNames } from "@/components/labels";
import { developerSeries, developerSeriesPath } from "@/lib/agents/dev-series";
import "./series.css";

// The developer series on the blog index (r10 F304): one row per series that has published posts, from the data. Name,
// how many posts, and the link to the series page. Renders nothing when no series has a published post.
export default async function SeriesStrip() {
  const t = await getTranslations({ locale: "en", namespace: "agents.devSeries" });
  const names = await labelNames("en");
  const all = developerSeries();
  if (!all.length) return null;
  return (
    <section className="dev-series-strip" aria-labelledby="dev-series-h">
      <h2 className="dev-series-strip-title" id="dev-series-h">
        {t("indexTitle")}
      </h2>
      <ul className="dev-series-list">
        {all.map((s) => (
          <li key={s.slug} className="dev-series-row">
            <AppLink className="dev-series-name" href={developerSeriesPath(s.slug)}>
              {names.series(s.slug)}
            </AppLink>
            <span className="dev-series-count">{t("stripCount", { count: s.parts.length })}</span>
            <AppLink className="dev-series-go" href={developerSeriesPath(s.slug)}>
              {t("stripLink")}
            </AppLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
