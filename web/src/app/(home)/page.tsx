import { getTranslations } from "next-intl/server";
import HomeHero from "@/components/home/HomeHero";
import HomeStory from "@/components/home/HomeStory";
import RecentPerMode from "@/components/home/RecentPerMode";
import SubscribeSlot from "@/components/slots/SubscribeSlot";
import { LOCALE } from "@/i18n/routing";
import { pageMetadata } from "@/lib/metadata";
import "@/styles/home.css";

export async function generateMetadata() {
  const t = await getTranslations({ locale: LOCALE, namespace: "home" });
  return pageMetadata("/", t("pageTitle"), t("metaDescription"));
}

// Home (r8 H1-H3, r9b H5-H6): four sections, then the footer.
//  1. hero: one viewport tall. His name (the page's one h1), one line explaining the site, the two sides as figures,
//     and a small link on to the stage.
//  2. story (#home-story, 2026-10-28): the three modes as chapters that scroll normally, the guide character sticky beside
//     them showing the pose of the chapter in the middle of the screen (HomeStory.tsx; the modes come from home/config.ts).
//  3. recent: each mode's three newest items as cards, with a link to the mode.
//  4. newsletter: the one subscribe form.
export default async function HomePage() {
  const t = await getTranslations({ locale: LOCALE, namespace: "home" });
  return (
    <div className="home">
      <HomeHero />
      <HomeStory />
      <section className="home-recent" data-home-section="recent" aria-labelledby="home-recent-title">
        <RecentPerMode />
      </section>
      <section className="home-subscribe" data-home-section="newsletter" aria-label={t("newsletterLabel")}>
        <SubscribeSlot place="home" />
      </section>
    </div>
  );
}
