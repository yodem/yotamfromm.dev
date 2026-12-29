import { getTranslations } from "next-intl/server";
import HomeHero from "@/components/home/HomeHero";
import HomeModes from "@/components/home/HomeModes";
import SubscribeSlot from "@/components/slots/SubscribeSlot";
import { LOCALE } from "@/i18n/routing";
import { pageMetadata } from "@/lib/metadata";
import "@/styles/home.css";

export async function generateMetadata() {
  const t = await getTranslations({ locale: LOCALE, namespace: "home" });
  return pageMetadata("/", t("pageTitle"), t("metaDescription"));
}

// Home (2026-12-23): three parts, then the footer.
//  1. hero: one viewport tall, a picture of the two characters at one desk, the headline (the page's one h1) and the verse.
//  2. modes: one section per mode, its character, what it is, the way in and its three newest pieces (HomeModes.tsx; the
//     modes come from home/config.ts).
//  3. newsletter: the one subscribe form.
export default async function HomePage() {
  const t = await getTranslations({ locale: LOCALE, namespace: "home" });
  return (
    <div className="home">
      <HomeHero />
      <HomeModes />
      <section className="home-subscribe" data-home-section="newsletter" aria-label={t("newsletterLabel")}>
        <SubscribeSlot place="home" />
      </section>
    </div>
  );
}
