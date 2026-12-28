import { getTranslations } from "next-intl/server";
import ImageSlot from "@/components/slots/ImageSlot";
import { DraftTag } from "@/components/ui";
import { LOCALE } from "@/i18n/routing";
import { MODE_HOME } from "@/lib/modes";
import { formatDate } from "@/lib/paths";
import { pageItems } from "@/lib/preview";
import { itemPath } from "@/lib/routes";
import { HOME_MODES } from "./config";
import { newestItems } from "./sample";

// "Recent per mode" (r8 H2): for each mode of the config, its newest published items as cards (cover, title, one
// line) and a link to the mode. Everything comes from the modes config and the content loader; adding a mode or an
// item changes this section with no edit here. A mode with nothing published yet shows its link and says so.
export default async function RecentPerMode() {
  const t = await getTranslations({ locale: LOCALE, namespace: "home" });
  return (
    <>
      <h2 id="home-recent-title" className="home-recent-title">
        {t("recent.title")}
      </h2>
      <div className="home-recent-modes">
        {HOME_MODES.map((m) => {
          const items = newestItems(m, pageItems({ mode: m }));
          return (
            <div key={m} className="home-recent-mode" data-mode={m} data-recent={m} role="group" aria-labelledby={`home-recent-${m}-title`}>
              <div className="home-recent-head">
                <h3 id={`home-recent-${m}-title`} className="home-recent-mode-title">
                  {t(`doors.${m}.title`)}
                </h3>
                <a className="home-recent-all" href={MODE_HOME[m]}>
                  {t("recent.all", { mode: t(`doors.${m}.title`) })}
                  <span aria-hidden="true"> ←</span>
                </a>
              </div>
              {items.length ? (
                <ul className="home-recent-cards">
                  {items.map((i) => (
                    <li key={`${i.mode}/${i.slug}`} className="home-recent-card">
                      <a className="home-recent-link" href={itemPath(i)}>
                        <span className="home-recent-cover" aria-hidden="true">
                          <ImageSlot item={i} />
                        </span>
                        <span className="home-recent-title-line">{i.title}</span>
                        {i.summary ? (
                          <span className="home-recent-line">{i.summary}</span>
                        ) : i.type !== "project" ? (
                          <time className="home-recent-line" dateTime={i.publishedAt}>
                            {formatDate(i.publishedAt)}
                          </time>
                        ) : null}
                      </a>
                      <DraftTag item={i} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="home-recent-empty">{t("recent.empty")}</p>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
