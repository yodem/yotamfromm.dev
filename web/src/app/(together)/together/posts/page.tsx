import { GuideHint } from "@/components/guide/Guide";
import { GUIDE_COPY } from "@/components/guide/copy";
import { getTranslations } from "next-intl/server";
import PageHead from "@/components/PageHead";
import ItemGrid from "@/components/ui/ItemGrid";
import { newestFirst } from "@/components/ui/ItemGridSections";
import { LOCALE } from "@/i18n/routing";
import { togetherPosts } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";
import "@/styles/together.css";
import "@/styles/reading.css";

export async function generateMetadata() {
  const t = await getTranslations({ locale: LOCALE, namespace: "together" });
  return pageMetadata("/together/posts/", t("postsTitle"), t("postsLead"));
}

// R6: the full posts index behind the home's "לכל הפוסטים" (the home shows the newest three). Every post, newest
// first, as a card (R2).
export default async function Posts() {
  const t = await getTranslations({ locale: LOCALE, namespace: "together" });
  return (
    <div className="bt-home bt-index wide-index">
      <PageHead title={t("postsTitle")} lead={t("postsLead")} />
      <GuideHint id="together-posts" place="index" text={GUIDE_COPY.hints.togetherPosts} />
      <ItemGrid items={newestFirst(togetherPosts())} look="together" headingLevel={2} priority />
    </div>
  );
}
