import { getTranslations } from "next-intl/server";
import HowIWorkSection from "@/components/developer/HowIWorkSection";
import { HOW_EPIGRAPH } from "@/components/developer/how-i-work/components";
import HowComponentCards from "@/components/developer/how-i-work/HowComponentCards";
import PageHead from "@/components/PageHead";
import { pageMetadata } from "@/lib/metadata";
import "@/styles/developer.css";
import "@/styles/reading.css";

export async function generateMetadata() {
  const t = await getTranslations({ locale: "en", namespace: "developer" });
  return pageMetadata("/developer/how-i-work/", t("how.title"), t("how.pageLead"));
}

// "איך אני עובד" (r8 D6, r10 H8): one card per component (content/how-i-work/components), then the working principles;
// the generated tools are the "tools" component's own page.
export default async function HowIWorkPage() {
  const t = await getTranslations({ locale: "en", namespace: "developer" });
  return (
    <div className="dev dev-index wide-index">
      <PageHead title={t("how.title")} lead={t("how.pageLead")} />
      <figure className="hiw-epigraph">
        <blockquote>
          <p className="hiw-epigraph-he" lang="he" dir="rtl">
            {HOW_EPIGRAPH.quoteHe}
          </p>
          <p className="hiw-epigraph-en">{HOW_EPIGRAPH.quoteEn}</p>
        </blockquote>
        <figcaption>{HOW_EPIGRAPH.source}</figcaption>
        <p className="hiw-epigraph-line">{HOW_EPIGRAPH.line}</p>
      </figure>
      <HowComponentCards />
      <HowIWorkSection full headingLevel={2} />
    </div>
  );
}
