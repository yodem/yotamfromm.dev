import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import AppLink from "@/components/AppLink";
import { labelNames } from "@/components/labels";
import SceneHead from "@/components/scene/SceneHead";
import ItemGrid from "@/components/ui/ItemGrid";
import { developerSeries, developerSeriesParts } from "@/lib/agents/dev-series";
import { pageMetadata } from "@/lib/metadata";
import "@/styles/developer.css";
import "../series.css";

type P = { params: Promise<{ slug: string }> };
// The slugs come from the published developer posts' own `series` front matter; nothing is listed here, and an unknown
// slug (or a series with only drafts) is a 404.
export const dynamicParams = false;
export const generateStaticParams = () => developerSeries().map((s) => ({ slug: s.slug }));

export async function generateMetadata({ params }: P) {
  const { slug } = await params;
  const t = await getTranslations({ locale: "en", namespace: "agents.devSeries" });
  const names = await labelNames("en");
  const count = developerSeriesParts(slug).length;
  return pageMetadata(`/developer/series/${slug}/`, t("pageTitle", { name: names.series(slug) }), t("lead", { count }));
}

// One developer series: its published posts in series order, as numbered cards (the number only).
export default async function Page({ params }: P) {
  const { slug } = await params;
  const parts = developerSeriesParts(slug);
  if (!parts.length) notFound();
  const t = await getTranslations({ locale: "en", namespace: "agents.devSeries" });
  const names = await labelNames("en");
  return (
    <div className="dev dev-index wide-index dev-series-page">
      <SceneHead mode="developer" title={t("pageTitle", { name: names.series(slug) })} intro={t("lead", { count: parts.length })} />
      <ItemGrid
        items={parts}
        look="developer"
        headingLevel={2}
        priority
        parts={(part, i) => <span className="dev-part">{part.series?.order ?? i + 1}</span>}
      />
      <p className="dev-series-back">
        <AppLink href="/developer/blog/">{t("backToBlog")}</AppLink>
      </p>
    </div>
  );
}
