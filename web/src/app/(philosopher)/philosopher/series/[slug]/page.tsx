import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { labelNames } from "@/components/labels";
import ListHead from "@/components/philosopher/ListHead";
import ItemGrid from "@/components/ui/ItemGrid";
import { partLabel, SERIES_LEAD } from "@/components/philosopher/copy";
import { LOCALE } from "@/i18n/routing";
import { seriesItems, seriesOf } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";
import "@/styles/philosopher.css";

type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => seriesOf("philosopher").map((slug) => ({ slug }));

export async function generateMetadata({ params }: P) {
  const { slug } = await params;
  const t = await getTranslations({ locale: LOCALE, namespace: "labels" });
  const names = await labelNames();
  return pageMetadata(`/philosopher/series/${slug}/`, t("seriesTitle", { name: names.series(slug) }));
}

// A series: its parts in order (an ordered list of paper cards, R2), each with its real "חלק n" mark. 404 when nothing published carries it.
export default async function Page({ params }: P) {
  const { slug } = await params;
  const items = seriesItems("philosopher", slug);
  if (!items.length) notFound();
  const t = await getTranslations({ locale: LOCALE, namespace: "labels" });
  const names = await labelNames();
  return (
    <div className="ph-list">
      <ListHead title={t("seriesTitle", { name: names.series(slug) })} lead={SERIES_LEAD} />
      <ItemGrid items={items} look="philosopher" headingLevel={2} priority parts={(i) => <p className="ph-part">{partLabel(i.series?.order ?? 1)}</p>} />
    </div>
  );
}
