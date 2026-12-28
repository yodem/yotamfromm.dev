// The home's one config module (r8 H1-H3, r9b H5, R-TE-17): which modes the hero shows as figures, which modes the
// "recent" section lists, and how many recent items each contributes. Nothing else in components/home lists modes.
import type { Mode } from "@/lib/modes";

/** The two figures in the hero, in reading order. The site is RTL, so the first is on the right (the start side). */
export const HERO_MODES = ["philosopher", "developer"] as const satisfies readonly Mode[];

/** The modes of the "recent" section and of the stage bar, in reading order. The stage has no default mode (r9c S3): the
 * scroll position picks it, and before the section and in its first third that is the first of these. */
export const HOME_MODES = ["philosopher", "together", "developer"] as const satisfies readonly Mode[];

/** Recent items per mode in the "recent" section (F248). */
export const RECENT_PER_MODE = 3;

/** Newest items per mode in the story's fan, the cards beside each chapter on wide screens (from 80rem). */
export const FAN_SIZE = 5;
