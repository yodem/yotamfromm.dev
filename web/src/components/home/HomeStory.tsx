import { getTranslations } from "next-intl/server";
import { ModeFigure } from "@/components/guide/Guide";
import { LOCALE } from "@/i18n/routing";
import { MODE_HOME } from "@/lib/modes";
import { HOME_MODES } from "./config";
import StageIcon, { MODE_ICON, MORE_ICONS } from "./StageIcon";
import StoryFan from "./StoryFan";
import StoryScroll from "./StoryScroll";

/**
 * The home's three modes as scrollytelling (2026-10-28, replacing the pinned stage): one chapter per mode, in the
 * config's order, each scrolling normally. A chapter holds the mode's name (h2), its short line, its description, three
 * short paragraphs and the link into the mode (r14, reader: the text as static cards again, a primary card with the mode's icon
 * and three small ones with theirs, all shown at once), on its own scene's ground; each ground fades in over the bottom of the one
 * before, so the page blends from one scene to the next as it is scrolled (home.css). The guide character is sticky
 * beside the chapters (inline start; a small pill at the top on a phone) and shows the pose of the chapter in the middle of
 * the screen; a slim indicator shows the position. StoryScroll (client) only marks which chapter that is. Everything is
 * in the server HTML and readable without script: the first pose and the first indicator step are marked from the start.
 */
export default async function HomeStory() {
  const t = await getTranslations({ locale: LOCALE, namespace: "home" });
  const first = HOME_MODES[0];
  const steps = (cls: string) => (
    <span className={cls} aria-hidden="true">
      {HOME_MODES.map((m) => (
        <span key={m} className={`${cls}-step`} data-step={m} data-current={m === first ? "" : undefined} />
      ))}
    </span>
  );
  return (
    <StoryScroll label={t("doorsTitle")} first={first}>
      <div className="home-story-rail" data-mode={first} aria-hidden="true">
        <div className="home-story-poses">
          {HOME_MODES.map((m) => (
            <div key={m} className="home-story-pose" data-pose={m} data-current={m === first ? "" : undefined}>
              {/* decoration: each chapter's heading names the mode */}
              <ModeFigure mode={m} alt="" priority={m === first} />
            </div>
          ))}
        </div>
        {steps("home-story-bar")}
      </div>
      {HOME_MODES.map((m) => (
        <article key={m} className="home-chapter" id={`home-chapter-${m}`} data-mode={m} data-chapter={m} aria-labelledby={`home-chapter-${m}-title`}>
          <span className="home-chapter-ground" aria-hidden="true" />
          <div className="home-chapter-body">
            <div className="home-chapter-card">
              <StageIcon paths={MODE_ICON[m]} className="home-card-icon home-card-icon-lead" />
              <h2 id={`home-chapter-${m}-title`} className="home-chapter-title">
                {t(`doors.${m}.title`)}
              </h2>
              <p className="home-chapter-short">{t(`doors.${m}.short`)}</p>
              <p className="home-chapter-lead">{t(`explain.${m}`)}</p>
            </div>
            <div className="home-chapter-more">
              {(["p1", "p2", "p3"] as const).map((k, i) => (
                <div key={k} className="home-more-card" data-more-card={k}>
                  <StageIcon paths={MORE_ICONS[m][i]} className="home-card-icon" />
                  <p className="home-chapter-para">{t(`more.${m}.${k}`)}</p>
                </div>
              ))}
            </div>
            <p className="home-chapter-go">
              <a className="home-chapter-link" href={MODE_HOME[m]} data-mode-link={m}>
                {t(`doors.${m}.enter`)}
              </a>
            </p>
          </div>
          <StoryFan mode={m} />
        </article>
      ))}
      <div className="home-story-dots-wrap" aria-hidden="true">
        <div className="home-story-dots-pill" data-mode={first}>
          {steps("home-story-dots")}
        </div>
      </div>
    </StoryScroll>
  );
}
