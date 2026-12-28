import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import SeriesParts from "@/components/together/SeriesParts";
import { labelNames } from "@/components/labels";
import { LOCALE } from "@/i18n/routing";
import { seriesItems, seriesOf } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";
import "@/styles/together.css";

type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => seriesOf("together").map((slug) => ({ slug }));

export async function generateMetadata({ params }: P) {
  const { slug } = await params;
  const t = await getTranslations({ locale: LOCALE, namespace: "labels" });
  const names = await labelNames();
  return pageMetadata(`/together/series/${slug}/`, t("seriesTitle", { name: names.series(slug) }));
}

// One series: its published parts in order, by number. 404 when nothing published carries it.
export default async function Page({ params }: P) {
  const { slug } = await params;
  const parts = seriesItems("together", slug);
  if (!parts.length) notFound();
  return <SeriesParts slug={slug} parts={parts} />;
}
