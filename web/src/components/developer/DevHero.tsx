import { getTranslations } from "next-intl/server";
import AppLink from "@/components/AppLink";
import Employer from "@/components/Employer";
import ModeHero from "@/components/home/ModeHero";
import "./developer-ui.css";

// The developer home's hero (r8 D1, D3; R-SS-23, R-UX-11, R-AP-29): the home's own `ModeHero` for the developer mode
// (the same guide figure and the same description from the same messages), in the developer scene, and the page's one
// contact button. The button is the only call to action here and is capped in width (never a strip).
export default async function DevHero() {
  const t = await getTranslations({ locale: "en", namespace: "developer" });
  return (
    <section className="dev-hero" data-mode="developer" aria-labelledby="dev-hero-title">
      <ModeHero mode="developer" priority headingLevel={1} id="dev-hero-title" linked={false} pageLocale="en" />
      <div className="dev-hero-extra">
        <Employer mode="developer" />
        <p className="dev-hero-action">
          <AppLink href="/contact/?mode=developer" className="btn btn-primary dev-hero-contact">
            {t("hero.contact")}
          </AppLink>
        </p>
      </div>
    </section>
  );
}
