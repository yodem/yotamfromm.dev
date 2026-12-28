import { GuideHint } from "@/components/guide/Guide";
import { GUIDE_COPY } from "@/components/guide/copy";
import { getTranslations } from "next-intl/server";
import PageHead from "@/components/PageHead";
import { SeriesGrid } from "@/components/ui/ItemGrid";
import { LOCALE } from "@/i18n/routing";
import { seriesOf } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";
import "@/styles/together.css";
import "@/styles/reading.css";

export async function generateMetadata() {
  const t = await getTranslations({ locale: LOCALE, namespace: "together" });
  return pageMetadata("/together/series/", t("seriesTitle"), t("seriesIndexLead"));
}

// R6: the full series index behind the home's "לכל הסדרות" (the home shows the three most recently active).
// Every series as a card (R2): the first part's cover, the name, the real count and the latest part.
export default async function SeriesIndex() {
  const t = await getTranslations({ locale: LOCALE, namespace: "together" });
  return (
    <div className="bt-home bt-index wide-index">
      <PageHead title={t("seriesTitle")} lead={t("seriesIndexLead")} />
      <GuideHint id="together-series" place="index" text={GUIDE_COPY.hints.series} />
      <SeriesGrid mode="together" slugs={seriesOf("together")} look="together" headingLevel={2} />
    </div>
  );
}
