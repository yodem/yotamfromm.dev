import { getTranslations } from "next-intl/server";
import { ModeFigure } from "@/components/guide/Guide";
import type { Locale } from "@/i18n/routing";
import { MODE_HOME, type Mode } from "@/lib/modes";

/**
 * One mode's hero content (r8 H1, D1): the mode's guide character as the link into the mode, then its name and
 * description. DOM order media, then description. The developer home renders
 * `<ModeHero mode="developer" headingLevel={1} />` ; the home tells the modes as chapters
 * (HomeStory.tsx) from the same data: the modes config and messages `home.doors.<mode>` / `home.explain.<mode>`. Server component; it carries no state.
 */
export default async function ModeHero({
  mode,
  priority = false,
  headingLevel = 2,
  id,
  linked = true,
  pageLocale,
}: {
  /** the language of the hero (default Hebrew: the home); the developer home passes "en" */
  pageLocale?: Locale;
  mode: Mode;
  /** the first viewport's image: load eagerly */
  priority?: boolean;
  headingLevel?: 1 | 2;
  /** id of the heading (for aria-labelledby on the wrapping section) */
  id?: string;
  /** the figure is the link into the mode; on the mode's own page it is a plain picture, not a link to itself */
  linked?: boolean;
}) {
  // The home stage (Hebrew) shows every mode; the developer home (English) shows its own hero: the page decides.
  const locale = pageLocale ?? "he";
  const t = await getTranslations({ locale, namespace: "home" });
  const Heading = headingLevel === 1 ? "h1" : "h2";
  return (
    <>
      {linked ? (
        <a className="home-panel-figure" href={MODE_HOME[mode]} data-mode-link={mode} aria-label={t(`doors.${mode}.enter`)}>
          <span className="home-panel-art">
            {/* the link's name is its aria-label; the pose itself is decoration here */}
            <ModeFigure mode={mode} alt="" priority={priority} />
          </span>
        </a>
      ) : (
        <div className="home-panel-figure">
          <span className="home-panel-art">
            <ModeFigure mode={mode} priority={priority} locale={locale} />
          </span>
        </div>
      )}
      <div className="home-panel-body">
        <Heading id={id} className="home-panel-title">
          {t(`doors.${mode}.title`)}
        </Heading>
        <p className="home-panel-text">{t(`explain.${mode}`)}</p>
      </div>
    </>
  );
}
