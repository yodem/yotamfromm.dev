import { getTranslations } from "next-intl/server";
import AppLink from "@/components/AppLink";
import Employer from "@/components/Employer";
import SceneHead from "@/components/scene/SceneHead";
import SceneLead from "@/components/scene/SceneLead";
import type { Item } from "@/lib/schema";
import "./developer-ui.css";

// The developer home's opener (r8 D1, D3; R-SS-23, R-UX-11, R-AP-29): the night seat at the home picture's desk, the same
// description the home gives the mode, the page's one contact button (the only filled one, never a strip), and the
// newest post.
export default async function DevHero({ lead }: { lead?: Item }) {
  const t = await getTranslations({ locale: "en", namespace: "developer" });
  const h = await getTranslations({ locale: "en", namespace: "home" });
  return (
    <SceneHead
      mode="developer"
      size="home"
      id="dev-hero-title"
      title={h("doors.developer.title")}
      intro={h("explain.developer")}
      className="dev-hero"
      extra={
        <div className="dev-hero-extra">
          <AppLink href="/contact/?mode=developer" className="btn btn-primary dev-hero-contact">
            {t("hero.contact")}
          </AppLink>
          <Employer mode="developer" />
        </div>
      }
      lead={lead ? <SceneLead item={lead} mode="developer" cta={t("readNewest")} /> : null}
    />
  );
}
