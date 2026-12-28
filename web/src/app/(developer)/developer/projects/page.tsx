import { GuideHint } from "@/components/guide/Guide";
import { guideCopy } from "@/components/guide/copy";
import { getTranslations } from "next-intl/server";
import PageHead from "@/components/PageHead";
import ItemGrid from "@/components/ui/ItemGrid";
import { newestFirst } from "@/components/ui/ItemGridSections";
import { projects } from "@/components/developer/data";
import { pageMetadata } from "@/lib/metadata";
import "@/styles/developer.css";
import "@/styles/reading.css";

export async function generateMetadata() {
  const t = await getTranslations({ locale: "en", namespace: "developer" });
  return pageMetadata("/developer/projects/", t("projectsIndex.title"), t("projectsIndex.lead"));
}

// R6: the full projects index behind the home's "לכל הפרויקטים" (the home lists the projects as plain entries).
// Every project as an editor card (R2: cover, title, type, date, summary, views), newest first like the home.
export default async function Projects() {
  const t = await getTranslations({ locale: "en", namespace: "developer" });
  return (
    <div className="dev dev-index wide-index">
      <PageHead title={t("projectsIndex.title")} lead={t("projectsIndex.lead")} />
      <GuideHint id="developer-projects" place="index" text={guideCopy("en").hints.developerProjects} locale="en" />
      <ItemGrid items={newestFirst(projects())} look="developer" headingLevel={2} priority />
    </div>
  );
}
