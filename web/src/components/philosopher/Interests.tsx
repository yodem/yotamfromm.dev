import { getTranslations } from "next-intl/server";
import AppLink from "@/components/AppLink";
import { labelNames } from "@/components/labels";
import { Reveal } from "@/components/motion";
import { LOCALE } from "@/i18n/routing";
import { categoryItems, categoriesOf, seriesItems, seriesOf } from "@/lib/content";
import { categoryPath, seriesPath } from "@/lib/routes";
import { partsCount, piecesCount } from "./copy";

// "Then my general interests" (Yotam): categories and series as large serif entry points, a list with thread rules
// between the entries, not cards. Each entry names how many published pieces it holds (counted, never invented).
function Arrow() {
  return (
    <svg className="ph-entry-arrow" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** `series={false}`: the categories only (the home lists the series as cards in their own section, R6). */
export default async function Interests({ series: withSeries = true }: { series?: boolean } = {}) {
  const t = await getTranslations({ locale: LOCALE, namespace: "philosopher" });
  const names = await labelNames();
  const categories = categoriesOf("philosopher");
  const series = withSeries ? seriesOf("philosopher") : [];
  if (!categories.length && !series.length) return null;
  return (
    <Reveal as="section" className="ph-interests" aria-labelledby="ph-interests-h">
      <h2 className="ph-section-title" id="ph-interests-h">
        {t("interestsTitle")}
      </h2>
      <div className="ph-interests-groups">
        {categories.length ? (
          <div className="ph-interest-group">
            <h3>{t("categoriesTitle")}</h3>
            <ul className="ph-entries">
              {categories.map((x) => (
                <li key={x}>
                  <AppLink href={categoryPath("philosopher", x)!} className="ph-entry">
                    <span className="ph-entry-name">{names.category(x)}</span>
                    <Arrow />
                  </AppLink>
                  <span className="ph-entry-note">{piecesCount(categoryItems("philosopher", x).length)}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {series.length ? (
          <div className="ph-interest-group">
            <h3>{t("seriesTitle")}</h3>
            <ul className="ph-entries">
              {series.map((s) => (
                <li key={s}>
                  <AppLink href={seriesPath("philosopher", s)!} className="ph-entry">
                    <span className="ph-entry-name">{names.series(s)}</span>
                    <Arrow />
                  </AppLink>
                  <span className="ph-entry-note">{partsCount(seriesItems("philosopher", s).length)}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </Reveal>
  );
}
