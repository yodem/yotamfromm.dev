import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { labelNames } from "@/components/labels";
import ListHead from "@/components/philosopher/ListHead";
import ItemGrid from "@/components/ui/ItemGrid";
import { CATEGORY_LEAD } from "@/components/philosopher/copy";
import { LOCALE } from "@/i18n/routing";
import { categoriesOf, categoryItems } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";
import "@/styles/philosopher.css";

type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => categoriesOf("philosopher").map((slug) => ({ slug }));

export async function generateMetadata({ params }: P) {
  const { slug } = await params;
  const t = await getTranslations({ locale: LOCALE, namespace: "labels" });
  const names = await labelNames();
  return pageMetadata(`/philosopher/category/${slug}/`, t("categoryTitle", { name: names.category(slug) }));
}

// A category: its pieces newest first, as paper cards (R2). 404 when nothing published carries it.
export default async function Page({ params }: P) {
  const { slug } = await params;
  const items = categoryItems("philosopher", slug);
  if (!items.length) notFound();
  const t = await getTranslations({ locale: LOCALE, namespace: "labels" });
  const names = await labelNames();
  return (
    <div className="ph-list">
      <ListHead title={t("categoryTitle", { name: names.category(slug) })} lead={CATEGORY_LEAD} />
      <ItemGrid items={items} look="philosopher" headingLevel={2} priority moreId="category-list" />
    </div>
  );
}
