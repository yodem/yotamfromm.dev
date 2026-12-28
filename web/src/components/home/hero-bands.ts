// The home hero's breakpoint bands (r11, r12): one still picture per band, each composed for its screen's shape. A band is a
// breakpoint and a screen shape, since a cover crop depends on the shape: the first matching <source> wins, so the order is
// the rule. HomeHero.tsx renders them; scripts/images/hero-spots.mjs places the moving parts under the same queries.
export const BANDS: readonly (readonly [string, string])[] = [
  ["hero-tall", "(max-width: 31.999rem) and (orientation: portrait)"], // phones
  ["hero-sm", "(max-width: 47.999rem) and (max-aspect-ratio: 3/4)"], // large phones, small tablets upright
  ["hero-md", "(max-aspect-ratio: 4/5)"], // tablets upright, and narrower screens from 3:4 to 4:5
  // short wide screens (a phone held sideways) and ultra-wide ones (12:5 and wider): the scene smaller, set low, so the
  // headline clears the antennae; the same query as hero.css's anchor for it
  ["hero-pano-short", "(min-aspect-ratio: 5/3) and (max-height: 35rem), (min-aspect-ratio: 12/5)"],
  ["hero-pano", "(min-aspect-ratio: 5/3)"], // widescreens (16:9 and wider): the scene as large as the desktop's
  ["hero-lg", "(max-width: 79.999rem) and (max-aspect-ratio: 7/5)"], // near-square: tablets sideways, small laptops
];
/** the desktop (7:5 to 5:3, and 80rem and up): the picture when no band matches */
export const DEFAULT_POSE = "hero-xl";
