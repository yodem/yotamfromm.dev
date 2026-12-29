import { getTranslations } from "next-intl/server";
import ListHead from "@/components/philosopher/ListHead";
import ItemGrid from "@/components/ui/ItemGrid";
import { LOCALE } from "@/i18n/routing";
import { philosopherArticles } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";
import "@/styles/philosopher.css";
import "@/styles/reading.css";

export async function generateMetadata() {
  const t = await getTranslations({ locale: LOCALE, namespace: "articles" });
  return pageMetadata("/philosopher/articles/", t("title"), t("intro"));
}

// The articles index: the rose list head, then every published article, newest first, as paper cards (R2).
export default async function Articles() {
  const t = await getTranslations({ locale: LOCALE, namespace: "articles" });
  return (
    <div className="ph-list wide-index">
      <ListHead title={t("title")} lead={t("intro")} />
      <ItemGrid items={philosopherArticles()} look="philosopher" headingLevel={2} priority moreId="articles-list" />
    </div>
  );
}
