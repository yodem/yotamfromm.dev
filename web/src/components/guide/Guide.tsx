// The guide character (r6 G21; content/character.md), an original illustrated scholar-robot, never Yotam (G19).
// - <ModeFigure mode/>: the mode's pose in a soft glow of the mode's colours; the home stage wraps it in the mode's
//   link (G1-G3). Pass `alt` when the link needs a different name.
// - <GuideHint id place text/>: a short contextual hint in a speech bubble beside the small pointing pose. It is a
//   role="note" with a name, never blocks content, closes with its button or Escape, and stays closed for this
//   visitor (localStorage, guideState.ts). It renders after hydration only, so a closed hint never flashes; without
//   JS there is no hint, and nothing else depends on it.
// Which character appears is decided only in characters.ts (mode -> pose); a hint follows the page's path.
// Motion: a slow idle bob only with prefers-reduced-motion: no-preference (guide.css); otherwise a static pose.
// Server components: the copy comes from the catalogue ("guide", copy.ts); the hint's interactive half is
// GuideHintClient.tsx.
import type { ReactNode } from "react";
import { CHARACTER } from "./character-manifest";
import { figurePose, type GuideMode } from "./characters";
import type { Locale } from "@/i18n/routing";
import { guideCopy } from "./copy";
import { GuideHintClient, HintNote, type GuideLink } from "./GuideHintClient";
import "./guide.css";

export { HintNote };
export type { GuideLink };

export type { GuideMode };

export function ModeFigure({
  mode,
  alt,
  priority = false,
  className,
  locale = "he",
}: {
  mode: GuideMode;
  /** the language of the default alt text (the page's locale) */
  locale?: Locale;
  alt?: string;
  /** the first viewport's image: load eagerly with high priority */
  priority?: boolean;
  className?: string;
}) {
  const img = CHARACTER[figurePose(mode)];
  return (
    <figure className={["guide-figure", className].filter(Boolean).join(" ")} data-mode={mode} data-guide-pose={mode}>
      <span className="guide-figure-glow" aria-hidden="true" />
      {img ? (
        <img
          className="guide-figure-img"
          src={img.src}
          alt={alt ?? guideCopy(locale).alt[mode]}
          width={img.width}
          height={img.height}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          fetchPriority={priority ? "high" : "auto"}
        />
      ) : (
        <span className="guide-figure-img guide-figure-empty" data-placeholder="" />
      )}
    </figure>
  );
}

export function GuideHint({ locale = "he", ...props }: {
  /** the language of the note's name and close button (the page's locale) */
  locale?: Locale;
  /** a short slug, unique per hint (e.g. "developer-home"); the close is remembered under it */
  id: string;
  /** where the hint sits: "home", "mode-home", "index", "article-end" (styling hook, data-place) */
  place: string;
  text: ReactNode;
  /** the character's mode; omitted = from the page's path (characters.ts), which is right for every page */
  mode?: GuideMode;
  /** optional next steps (the article-end nudge: next piece, subscribe) */
  links?: GuideLink[];
  className?: string;
}) {
  const G = guideCopy(locale);
  return <GuideHintClient {...props} labels={{ noteLabel: G.noteLabel, close: G.close }} />;
}
