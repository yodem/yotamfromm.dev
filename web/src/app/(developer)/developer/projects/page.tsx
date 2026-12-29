import { getTranslations } from "next-intl/server";
import SceneHead from "@/components/scene/SceneHead";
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
      <SceneHead mode="developer" title={t("projectsIndex.title")} intro={t("projectsIndex.lead")} />
      <ItemGrid items={newestFirst(projects())} look="developer" headingLevel={2} priority moreId="projects-list" />
    </div>
  );
}
