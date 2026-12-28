import { getTranslations } from "next-intl/server";
import { CHARACTER, type CharacterImage } from "@/components/guide/character-manifest";
import { LOCALE } from "@/i18n/routing";
import { BANDS, DEFAULT_POSE } from "./hero-bands";
import { EYES, HEADS, MOTES, SPARKS } from "./hero-motion";
import { EPIGRAPH, EPIGRAPH_REF } from "@/lib/site";
import "@/styles/hero.css";
import "@/styles/hero-motion.css";
import "@/styles/hero-motion-boxes.css";

/**
 * The home hero (r9c H7, F297/F298): a picture of the two characters at one desk and two lines (r12: the headline is the
 * page's one h1; his name is in the title and the header, not here). Nothing in it is
 * interactive: no link, no button, no hover. The pictures come through the character manifest (never a hard-coded path);
 * until one exists the frame shows a quiet placeholder.
 * Full-bleed, one screen tall (r10): the header floats over it as glass. A server component.
 * r11: one still picture per breakpoint band, each composed for its screen's shape (characters low, a calm top for the
 * headline), cover-fitted to the hero; the bands and their order are in hero-bands.ts.
 */
const POSES = CHARACTER as Record<string, CharacterImage | null>;
/** the desktop (7:5 to 5:3, and 80rem and up), the default; the old wide picture until hero-xl exists */
const HERO_IMAGE = POSES[DEFAULT_POSE] ?? POSES["hero-wide"] ?? null;
const SOURCES = BANDS.flatMap(([pose, media]) => {
  const img = POSES[pose];
  return img ? [{ pose, media, img }] : [];
});

/** each band's picture as a CSS variable, from the manifest (with its content hash): the moving head crops in
 * hero-motion-boxes.css read var(--hero-pic-<pose>), so no stylesheet names a picture file */
const PICS = Object.fromEntries(
  [...BANDS.map(([pose]) => pose), DEFAULT_POSE].flatMap((pose) => (POSES[pose] ? [[`--hero-pic-${pose}`, `url("${POSES[pose]!.src}")`]] : [])),
) as React.CSSProperties;

export default async function HomeHero() {
  const t = await getTranslations({ locale: LOCALE, namespace: "home" });
  return (
    <section className="home-hero" data-home-section="hero" aria-labelledby="home-title" style={PICS}>
      <div className="home-hero-text">
        <h1 id="home-title" className="home-hero-line">
          {t("heroLine")}
        </h1>
        <p className="home-hero-sub">{t("heroSub")}</p>
      </div>
      <figure className="hero-epigraph">
        <p className="hero-epigraph-verse">{EPIGRAPH}</p>
        <figcaption className="hero-epigraph-ref">{EPIGRAPH_REF}</figcaption>
      </figure>
      <div className="home-hero-frame">
        {HERO_IMAGE ? (
          <picture>
            {SOURCES.map(({ pose, media, img }) => (
              <source key={pose} media={media} srcSet={img.src} width={img.width} height={img.height} />
            ))}
            <img
              className="home-hero-img"
              src={HERO_IMAGE.src}
              alt={t("heroAlt")}
              width={HERO_IMAGE.width}
              height={HERO_IMAGE.height}
              loading="eager"
              decoding="async"
              fetchPriority="high"
            />
          </picture>
        ) : (
          <span className="home-hero-empty" data-placeholder="" />
        )}
        {/* r12: the small movements, placed on the band's picture (hero-motion-boxes.css); decoration only */}
        {HERO_IMAGE && (
          <div className="hm-stage" aria-hidden="true">
            <span className="hm-lamp" />
            {MOTES.map((i) => (
              <span key={`m${i}`} className={`hm-mote hm-mote-${i}`} />
            ))}
            {SPARKS.map((i) => (
              <span key={`s${i}`} className={`hm-spark hm-spark-${i}`} />
            ))}
            {HEADS.map((i) => (
              <span key={`h${i}`} className={`hm-head hm-head-${i}`} />
            ))}
            {EYES.map((i) => (
              <span key={`e${i}`} className={`hm-eye hm-eye-${i}`} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
