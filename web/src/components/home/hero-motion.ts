// The hero's moving layers (r12): their indices only. Their boxes are in styles/hero-motion-boxes.css (generated per band
// picture by scripts/images/hero-spots.mjs, which uses the same counts) and their motion in styles/hero-motion.css.
export const MOTES = [0, 1, 2, 3, 4, 5, 6, 7] as const;
export const SPARKS = [0, 1, 2, 3, 4, 5] as const;
/** the four eyes, left to right on the picture: the developer's two, then the philosopher's */
export const EYES = [0, 1, 2, 3] as const;
/** the two heads, left to right on the picture: the developer's, then the philosopher's (each sways and bobs a little) */
export const HEADS = [0, 1] as const;
