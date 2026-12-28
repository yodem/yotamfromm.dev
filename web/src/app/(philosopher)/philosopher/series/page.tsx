import { getTranslations } from "next-intl/server";
import ListHead from "@/components/philosopher/ListHead";
import { SeriesGrid } from "@/components/ui/ItemGrid";
import { LOCALE } from "@/i18n/routing";
import { seriesOf } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";
import "@/styles/philosopher.css";
import "@/styles/reading.css";

export async function generateMetadata() {
  const t = await getTranslations({ locale: LOCALE, namespace: "philosopher" });
  return pageMetadata("/philosopher/series/", t("seriesIndexTitle"), t("seriesIndexLead"));
}

// R6: the full series index behind the home's "לכל הסדרות" (the home shows the three most recently active).
// Every series as a paper card (R2): the first part's cover, the name, the real count and the latest part.
export default async function SeriesIndex() {
  const t = await getTranslations({ locale: LOCALE, namespace: "philosopher" });
  return (
    <div className="ph-list wide-index cards-wide">
      <ListHead title={t("seriesIndexTitle")} lead={t("seriesIndexLead")} />
      <SeriesGrid mode="philosopher" slugs={seriesOf("philosopher")} look="philosopher" headingLevel={2} />
    </div>
  );
}
