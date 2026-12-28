// Copy for the CV page, its PDF and the portrait (r6 G20, G25), from the catalogue's "cv" namespace. The CV is part of
// the developer section, so it is English (messages/en.json); cvCopy("he") keeps the Hebrew catalogue reachable. Server
// code only (DownloadCv gets its labels as props). No fact about Yotam lives here: every fact comes from
// content/cv-facts.json (published only) or from a published project item.
import { copyOf } from "@/i18n/he";
import type { Locale } from "@/i18n/routing";

export const cvCopy = (locale: Locale = "en") => ({
  ...copyOf(locale).cv,
  /** Organisation names for "Experience: <org>" source sections. An org missing here is shown as written (lang=en). */
  orgs: copyOf(locale).cv.orgs as Record<string, string>,
});

/** The CV's copy: English. */
export const CV_COPY = cvCopy("en");
