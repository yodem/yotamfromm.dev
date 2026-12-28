import { GuideHint } from "@/components/guide/Guide";
import { guideCopy } from "@/components/guide/copy";
import { getTranslations } from "next-intl/server";
import PageHead from "@/components/PageHead";
import ItemGrid from "@/components/ui/ItemGrid";
import { newestFirst } from "@/components/ui/ItemGridSections";
import { posts } from "@/components/developer/data";
import { pageMetadata } from "@/lib/metadata";
import SeriesStrip from "../series/SeriesStrip";
import "@/styles/developer.css";
import "@/styles/reading.css";

export async function generateMetadata() {
  const t = await getTranslations({ locale: "en", namespace: "writing" });
  return pageMetadata("/developer/blog/", t("title"), t("intro"));
}

// Every developer post, newest first, as cover cards (R2, r8 D8). The route is /developer/blog/ (was /developer/blog/).
export default async function Writing() {
  const t = await getTranslations({ locale: "en", namespace: "writing" });
  return (
    <div className="dev dev-index wide-index">
      <PageHead title={t("title")} lead={t("intro")} />
      <GuideHint id="developer-writing" place="index" text={guideCopy("en").hints.developerWriting} locale="en" />
      <SeriesStrip />
      <ItemGrid items={newestFirst(posts())} look="developer" headingLevel={2} priority />
    </div>
  );
}
