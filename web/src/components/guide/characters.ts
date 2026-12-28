// The ONE mapping from a mode to its guide character (r8 G6/T3; R-VI-15, R-SS-19, R-TE-17). Nothing else in the code
// base chooses an avatar image by mode: pages, hints and figures ask this file.
//   developer   = the dark slate character; philosopher = the cream character;
//   together    = both (the handshake figure) and one half-dark, half-cream character for the hint.
// Pages that belong to no mode (home-level: about, contact, privacy, tags) show the together character, since they
// belong to both sides. Pure data and one function: safe to import from client components.
import { CHARACTER, type CharacterPose } from "./character-manifest";

export type GuideMode = "developer" | "together" | "philosopher";

export interface ModeCharacter {
  /** the large pose (home stage, page figures) */
  figure: CharacterPose;
  /** the small round pose beside a hint */
  hint: CharacterPose;
}

export const CHARACTER_BY_MODE: Record<GuideMode, ModeCharacter> = {
  developer: { figure: "developer", hint: "hint-developer" },
  philosopher: { figure: "philosopher", hint: "hint-philosopher" },
  together: { figure: "together", hint: "hint-together" },
};

/** The illustration at the top of the weekly newsletter email: the two characters at one desk (home hero, wide crop). */
export const MAIL_HERO = CHARACTER["hero-wide"];

/** The mode of pages that belong to none (they belong to both sides). */
export const SHARED_PAGE_MODE: GuideMode = "together";

/** The mode a path belongs to by its first segment, or the shared-page mode. Accepts "/developer/x/" with any query. */
export function guideModeOfPath(pathname: string | null | undefined): GuideMode {
  const first = (pathname ?? "").split(/[?#]/)[0].split("/").filter(Boolean)[0] ?? "";
  return Object.prototype.hasOwnProperty.call(CHARACTER_BY_MODE, first) ? (first as GuideMode) : SHARED_PAGE_MODE;
}

export const figurePose = (mode: GuideMode): CharacterPose => CHARACTER_BY_MODE[mode].figure;
export const hintPose = (mode: GuideMode): CharacterPose => CHARACTER_BY_MODE[mode].hint;
