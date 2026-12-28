import { getTranslations } from "next-intl/server";
import { labelNames } from "@/components/labels";
import SubscribeSlot from "@/components/slots/SubscribeSlot";
import ItemGrid from "@/components/ui/ItemGrid";
import { LOCALE } from "@/i18n/routing";
import type { Item } from "@/lib/schema";
import { SERIES_LEAD, partsCount } from "./copy";
import PartMark from "./PartMark";

// A series page: the series name, how many parts, then the parts in order (a real sequence, so an <ol>) as cards
// (R2), each with its number (series.order). Ends with the one newsletter.
export default async function SeriesParts({ slug, parts }: { slug: string; parts: Item[] }) {
  const t = await getTranslations({ locale: LOCALE, namespace: "labels" });
  const names = await labelNames();
  const m = parts.length;
  return (
    <div className="bt-series-page">
      <header className="bt-series-head">
        <h1 className="bt-post-title">{t("seriesTitle", { name: names.series(slug) })}</h1>
        <p className="bt-post-lead">
          {partsCount(m)}. {SERIES_LEAD}
        </p>
      </header>
      <ItemGrid items={parts} look="together" headingLevel={2} priority parts={(part, i) => <PartMark n={part.series?.order ?? i + 1} />} />
      <SubscribeSlot place="mode-home" returnTo={`/together/series/${slug}/`} />
    </div>
  );
}
