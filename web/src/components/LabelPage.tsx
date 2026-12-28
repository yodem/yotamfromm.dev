import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { localeOfMode } from "@/i18n/routing";
import { categoryItems, seriesItems } from "@/lib/content";
import type { Mode } from "@/lib/schema";
import ItemList from "./ItemList";
import PageHead from "./PageHead";
import { labelNames } from "./labels";

// A series page (items in series order) or a category page (newest first). 404 when nothing published carries it.
export default async function LabelPage({ kind, mode, slug }: { kind: "series" | "category"; mode: Mode; slug: string }) {
  const items = kind === "series" ? seriesItems(mode, slug) : categoryItems(mode, slug);
  if (!items.length) notFound();
  const locale = localeOfMode(mode);
  const t = await getTranslations({ locale, namespace: "labels" });
  const names = await labelNames(locale);
  const title = kind === "series" ? t("seriesTitle", { name: names.series(slug) }) : t("categoryTitle", { name: names.category(slug) });
  return (
    <>
      <PageHead title={title} />
      <ItemList items={items} showType locale={locale} />
    </>
  );
}
