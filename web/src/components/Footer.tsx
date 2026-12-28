import { getTranslations } from "next-intl/server";
import { localeOfMode } from "@/i18n/routing";
import { MODE_HOME, MODES } from "@/lib/modes";
import type { HeaderMode } from "./Header";
import AppLink from "./AppLink";
import { configuredGaId } from "./engagement/AnalyticsCore";

// The footer: the links, then the no-tracking line (only while the build has no GA id, P7: with one, analytics can
// run after consent, so the line would be false) and the copyright. No epigraph (r2 S5): Ecclesiastes 7:18
// appears once, in the home hero.
export default async function Footer({ mode = "home" }: { mode?: HeaderMode }) {
  const locale = localeOfMode(mode);
  const t = await getTranslations({ locale, namespace: "footer" });
  const n = await getTranslations({ locale, namespace: "nav" });
  const m = await getTranslations({ locale, namespace: "modes" });
  // r14 (reader): the Hebrew mode names stay Hebrew on English pages, with lang="he".
  const he = await getTranslations({ locale: "he", namespace: "modes" });
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <nav className="footer-nav" aria-label={t("label")}>
          <ul className="footer-links">
            {MODES.map((x) => (
              <li key={x}>
                {x === "developer" || locale === "he" ? (
                  <AppLink href={MODE_HOME[x]}>{m(x)}</AppLink>
                ) : (
                  <AppLink href={MODE_HOME[x]} lang="he" dir="rtl">{he(x)}</AppLink>
                )}
              </li>
            ))}
            <li><AppLink href="/about/">{n("about")}</AppLink></li>
            <li><AppLink href="/contact/">{n("contact")}</AppLink></li>
            <li><AppLink href="/privacy/">{t("privacy")}</AppLink></li>
            <li><a href="/rss/all.xml">{t("rss")}</a></li>
          </ul>
        </nav>
        <div className="footer-fine">
          {configuredGaId() ? null : <p className="footer-note">{t("noTracking")}</p>}
          <p className="footer-copy">
            {t("copyright")} · <AppLink href="/privacy/#terms">{t("terms")}</AppLink>
          </p>
        </div>
      </div>
    </footer>
  );
}
