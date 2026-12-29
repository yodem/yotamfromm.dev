import { getTranslations } from "next-intl/server";
import SceneHead from "@/components/scene/SceneHead";
import SceneLead from "@/components/scene/SceneLead";
import { LOCALE } from "@/i18n/routing";
import type { Item } from "@/lib/schema";
import { openingLines } from "./body";

// The Philosopher opener: the lamp's seat on the rose cloth, the section's name and, under it, the newest piece (Yotam:
// recents first) with its opening lines and exactly one link.
export default async function Masthead({ lead }: { lead?: Item }) {
  const t = await getTranslations({ locale: LOCALE, namespace: "philosopher" });
  return (
    <SceneHead
      mode="philosopher"
      size="home"
      id="ph-title"
      title={t("title")}
      intro={t("metaDescription")}
      className="ph-masthead"
      lead={
        lead ? (
          <SceneLead item={lead} mode="philosopher" cta={t("readNewest")} opening={lead.type === "article" && lead.abstract ? lead.abstract : openingLines(lead.body) || lead.summary} />
        ) : null
      }
    />
  );
}
