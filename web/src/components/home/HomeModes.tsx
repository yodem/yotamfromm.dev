import { getTranslations } from "next-intl/server";
import { ModeFigure } from "@/components/guide/Guide";
import Card, { itemCard } from "@/components/ui/Card";
import { LOCALE } from "@/i18n/routing";
import { MODE_HOME } from "@/lib/modes";
import { pageItems } from "@/lib/preview";
import { HOME_MODES } from "./config";
import { newestItems } from "./sample";

/**
 * The home's three modes (2026-12-23, replacing the scroll story and the "recent" bands, which told each mode twice): one
 * section per mode of the config, each with the mode's character, its name (h2), its short line, its description, the
 * way in, and its newest published pieces as the site's one card (components/ui/Card.tsx). Everything scrolls normally;
 * nothing is pinned, animated or scripted. The items come from the content loader, so a new piece changes the section with
 * no edit here; a mode with nothing published says so. Where the character sits is the only thing that differs (home.css).
 * A server component.
 */
export default async function HomeModes() {
  const t = await getTranslations({ locale: LOCALE, namespace: "home" });
  const c = await getTranslations({ locale: LOCALE, namespace: "content" });
  return (
    <section className="home-modes" id="home-modes" data-home-section="modes" aria-label={t("recent.title")}>
      {HOME_MODES.map((m) => {
        const items = newestItems(m, pageItems({ mode: m }));
        return (
          <article key={m} className="home-mode" id={`home-mode-${m}`} data-mode={m} aria-labelledby={`home-mode-${m}-title`}>
            <span className="home-mode-ground" aria-hidden="true" />
            <div className="home-mode-figure">
              {/* decoration: the heading names the mode */}
              <ModeFigure mode={m} alt="" />
            </div>
            <div className="home-mode-head">
              <h2 id={`home-mode-${m}-title`} className="home-mode-title">
                {t(`doors.${m}.title`)}
              </h2>
              <p className="home-mode-short">{t(`doors.${m}.short`)}</p>
              <p className="home-mode-lead">{t(`explain.${m}`)}</p>
              <p className="home-mode-go">
                <a className="home-mode-link" href={MODE_HOME[m]} data-mode-link={m}>
                  {t(`doors.${m}.enter`)}
                </a>
              </p>
            </div>
            {items.length ? (
              <ul className="home-mode-cards" data-recent={m} aria-label={t("recent.list", { mode: t(`doors.${m}.title`) })}>
                {items.map((i) => (
                  <li key={i.slug}>
                    <Card {...itemCard(i, m, c(`type.${i.type}`), LOCALE)} summary={undefined} views={undefined} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="home-mode-empty">{t("recent.empty")}</p>
            )}
          </article>
        );
      })}
    </section>
  );
}
