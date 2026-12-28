// The faces of DESIGN.md v1 (and, for the English developer pages, Public Sans), from Google Fonts through next/font/google: downloaded at build time and served
// from this site (no request to Google from the browser, so the CSP's font-src 'self' holds). Each sets one --ff-*
// variable on <html>; tokens.css maps the roles (--font-display, --font-body, ...) onto them with named fallbacks.
// Only the two above-the-fold faces preload. The self-hosted Rubik / Frank woff2 files beside this file stay:
// scripts/make-og.mjs loads them by path for the OG images.
import { Frank_Ruhl_Libre, JetBrains_Mono, Miriam_Libre, Noto_Serif_Hebrew, Public_Sans } from "next/font/google";

/** Display: the verse, headings on home, together and philosopher, the name. */
export const frank = Frank_Ruhl_Libre({ subsets: ["hebrew", "latin"], display: "swap", variable: "--ff-frank", preload: true });

/** Philosopher body (18px / 1.6). */
export const notoSerif = Noto_Serif_Hebrew({ subsets: ["hebrew", "latin"], display: "swap", variable: "--ff-noto-serif", preload: false });

/** UI, developer and together body, admin. */
export const miriam = Miriam_Libre({ subsets: ["hebrew", "latin"], display: "swap", variable: "--ff-miriam", preload: true });

/** Real code and commands only (Latin; Hebrew falls back to Miriam Libre through --font-mono). */
export const mono = JetBrains_Mono({ subsets: ["latin"], display: "swap", variable: "--ff-mono", preload: false });

/** English body and headings on the developer section (r12): Latin only; a Hebrew run falls back to Miriam Libre through --font-body-en. */
export const publicSans = Public_Sans({ subsets: ["latin"], style: ["normal", "italic"], display: "swap", variable: "--ff-public", preload: false });
