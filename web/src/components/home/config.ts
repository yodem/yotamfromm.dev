// The home's one config module (r8 H1-H3, R-TE-17): which modes the hero shows as figures and which modes get a section
// (HomeModes.tsx). Nothing else in components/home lists modes.
import type { Mode } from "@/lib/modes";

/** The two figures in the hero, in reading order. The site is RTL, so the first is on the right (the start side). */
export const HERO_MODES = ["philosopher", "developer"] as const satisfies readonly Mode[];

/** The modes that get a section on the home, in reading order. */
export const HOME_MODES = ["philosopher", "together", "developer"] as const satisfies readonly Mode[];

/** Newest items per mode in its section (F248, R-UX-06). */
export const RECENT_PER_MODE = 3;
