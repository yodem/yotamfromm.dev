// The CV life timeline (r7 C1-C3): which fact ids feed which entry, newest first. Pure data and one builder, shared
// by the page and the tests. Words (role, organisation, dates, one-line summary) are in the catalogue's "cv.tl" (English on the page);
// the detail lines are the texts of the facts below, so nothing on the timeline is written twice.
import type { Locale } from "@/i18n/routing";
import { cvCopy } from "./copy";
import type { CvDoc } from "./cv-data";

export type TlKind = "work" | "army" | "education" | "community" | "award";
export const TL_KINDS: TlKind[] = ["work", "army", "education", "community", "award"];

type Def = {
  id: string;
  kind: TlKind;
  /** the year the entry sorts and sticks under; null = no single year (shown under "along the way") */
  year: number | null;
  /** approximate (never guessed exactly): the marker shows "≈" */
  approx?: boolean;
  current?: boolean;
  /** facts shown as the entry's details */
  facts: string[];
  /** site paths that relate to the entry */
  links?: Array<"projects" | "writing" | "philosopher" | "about">;
  /** visible tags (keys of cv.tags in messages/he.json), for example volunteering (R-UX-09) */
  tags?: string[];
  /** public external pages, as keys of cv.extLinks (label) -> URL */
  ext?: Record<string, string>;
};

export const TIMELINE: Def[] = [
  { id: "sefaria", kind: "work", year: 2025, current: true, facts: ["ai-05-sefaria-role", "r7-sefaria-llm", "ai-07-sefaria-assistant", "r7-sefaria-eval", "ai-09-sefaria-retrieval", "r10-sefaria-devops-wiki"], links: ["projects", "writing"] },
  { id: "biu-ba", kind: "education", year: 2024, current: true, facts: ["ai-19-edu-ba", "r8-ba-honors-rector"], links: ["philosopher"] },
  { id: "idf", kind: "army", year: 2022, facts: ["fs-03-idf-role", "fs-04-idf-panel", "fs-06-idf-redesign", "r7-idf-techlead"] },
  { id: "sheba", kind: "work", year: 2022, facts: ["fs-08-sheba"], tags: ["volunteer"] },
  { id: "openu", kind: "education", year: 2022, facts: ["r7-open-university"] },
  { id: "unit8200", kind: "army", year: 2022, facts: ["fs-14-edu-8200", "r8-army-track"] },
  { id: "service", kind: "army", year: 2019, facts: ["r8-army-service", "r7-combat-training", "fs-18-award-sergeant"] },
  { id: "redhat-intern", kind: "work", year: 2019, facts: ["fs-11-redhat-intern"] },
  { id: "eilat", kind: "community", year: 2018, facts: ["r7-eilat-service", "fs-21-community-service-year"] },
  { id: "taekwondo", kind: "award", year: 2018, facts: ["fs-19-award-taekwondo"] },
  { id: "makerspace", kind: "community", year: 2017, facts: ["r7-makerspace", "r8-makerspace-unrealized"] },
  { id: "golan", kind: "community", year: 2016, facts: ["fs-23-community-golan"] },
  { id: "redhat-vr", kind: "work", year: 2015, facts: ["fs-10-redhat-vr", "r8-vr-rosvr", "r8-vr-heartstone", "r8-vr-loki"], links: ["projects"], ext: { rosvr: "https://github.com/RedHat-Israel/rosvr", heartstone: "https://github.com/ByfrostVR/HeartstoneVR", loki: "https://github.com/yodem/Project_Loki" } },
  { id: "ostrovsky", kind: "education", year: 2015, facts: ["fs-15-edu-highschool"] },
  { id: "rose", kind: "award", year: 2015, facts: ["fs-16-edu-rose", "fs-20-award-rose"] },
  { id: "teaching", kind: "work", year: null, facts: ["ai-16-speaking-prompt", "ai-17-speaking-harness"], links: ["writing"] },
  { id: "courses", kind: "education", year: null, facts: ["ai-20-edu-courses", "r7-udemy"] },
  { id: "youth-movement", kind: "community", year: null, facts: ["r7-youth-movement"] },
];

const LINKS = {
  projects: "/developer/projects/",
  writing: "/developer/blog/",
  philosopher: "/philosopher/",
  about: "/about/",
} as const;

export type TlEntry = {
  id: string;
  kind: TlKind;
  year: string | null;
  current: boolean;
  role: string;
  org: string;
  dates: string;
  blurb: string;
  details: string[];
  tags: string[];
  links: Array<{ href: string; label: string; external?: boolean }>;
};

/** The entries for the page. A detail line appears only if its fact is shown on the CV (cv.text). */
export function buildTimeline(cv: Pick<CvDoc, "text">, locale: Locale = "en"): TlEntry[] {
  const CV_COPY = cvCopy(locale);
  const tl = CV_COPY.tl as Record<string, { role: string; org: string; dates: string; blurb: string }>;
  return TIMELINE.map((d) => ({
    id: d.id,
    kind: d.kind,
    year: d.year === null ? null : `${d.approx ? "≈" : ""}${d.year}`,
    current: !!d.current,
    ...tl[d.id],
    details: d.facts.map((f) => cv.text[f]).filter((t): t is string => !!t),
    tags: (d.tags ?? []).map((k) => (CV_COPY.tags as Record<string, string>)[k]),
    links: [
      ...(d.links ?? []).map((k) => ({ href: LINKS[k], label: CV_COPY.linkLabels[k] })),
      ...Object.entries(d.ext ?? {}).map(([k, href]) => ({ href, label: (CV_COPY.extLinks as Record<string, string>)[k], external: true })),
    ],
  }));
}
