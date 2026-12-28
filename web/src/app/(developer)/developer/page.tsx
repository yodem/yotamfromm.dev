import { GuideHint } from "@/components/guide/Guide";
import { guideCopy } from "@/components/guide/copy";
import { getTranslations } from "next-intl/server";
import AppLink from "@/components/AppLink";
import DevHero from "@/components/developer/DevHero";
import HowIWorkSection from "@/components/developer/HowIWorkSection";
import ProjectList from "@/components/developer/ProjectList";
import { byOutcome, posts, projects } from "@/components/developer/data";
import SubscribeSlot from "@/components/slots/SubscribeSlot";
import ItemGrid from "@/components/ui/ItemGrid";
import { latest } from "@/components/ui/ItemGridSections";
import { pageMetadata } from "@/lib/metadata";
import "@/styles/developer.css";

export async function generateMetadata() {
  const t = await getTranslations({ locale: "en", namespace: "developer" });
  return pageMetadata("/developer/", t("metaTitle"), t("metaDescription"));
}

// Developer home (r8 D1-D3, D6; order changed 2026-10-29): the hero is the home page's developer hero (same figure, same
// description) with the one contact button; below it the newest posts as cover cards, "How I work" (each principle with a
// button to its component page), and the project list (a plain grid of cards, each with the project title, a cover and
// an outcome badge, no tree and no tabs; active first, then shipped, paused, did not work out). No call-to-action strip anywhere (R-AP-29). Hidden
// projects never get here (components/developer/data.ts).
export default async function DeveloperHome() {
  const t = await getTranslations({ locale: "en", namespace: "developer" });
  const projectItems = byOutcome(projects());
  const postItems = posts();
  return (
    <div className="dev">
      <DevHero />
      <GuideHint id="developer-home" place="mode-home" text={guideCopy("en").hints.developerHome} locale="en" />
      <section className="cards-section dev-writing" aria-labelledby="writing-h">
        <div className="cards-section-head">
          <h2 className="section-title" id="writing-h">
            {t("writingTitle")}
          </h2>
          {postItems.length ? (
            <AppLink href="/developer/blog/" className="cards-more">
              {t("allWriting")}
            </AppLink>
          ) : null}
        </div>
        <ItemGrid items={latest(postItems)} look="developer" />
      </section>
      <HowIWorkSection />
      {projectItems.length ? (
        <section className="cards-section dev-projects" aria-labelledby="projects-h">
          <div className="cards-section-head">
            <h2 className="section-title" id="projects-h">
              {t("projectsTitle")}
            </h2>
            <AppLink href="/developer/projects/" className="cards-more">
              {t("allProjects")}
            </AppLink>
          </div>
          <p className="dev-primary">
            {t("primaryWork")}{" "}
            <a href="https://github.com/Sefaria/Sefaria-Project" rel="noopener noreferrer">
              {t("primaryWorkLink")}
            </a>
          </p>
          <ProjectList items={projectItems} label={t("projectsTitle")} />
        </section>
      ) : null}
      <SubscribeSlot place="mode-home" returnTo="/developer/" locale="en" />
    </div>
  );
}
