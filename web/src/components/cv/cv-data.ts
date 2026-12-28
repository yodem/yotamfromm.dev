// The CV built from content/cv-facts.json (r6 G25). Pure apart from the JSON import, so the page, the PDF route and
// the tests share one rule:
// - a fact is shown only when its status is "published". The gate on flagged facts sits at publish time: the CMS's
//   bulk publish refuses any fact with a hold flag (cvFactHeld: number-, title- or impact-claim-needs-check,
//   source-disputed, person-name:*) unless Yotam confirms he checked it (lib/cms/bulk.ts); the flags stay on the
//   fact as a record of what was checked. Round 6 (G25) published only facts with no hold flag.
// - facts are grouped by their CV section; experience is grouped per organisation; empty sections are dropped.
import factsJson from "../../../content/cv-facts.json";
import { CvFact, cvFactHeld } from "@/lib/cms/schemas";
import type { Locale } from "@/i18n/routing";
import { CV_COPY, cvCopy } from "./copy";

export type SectionKey = keyof typeof CV_COPY.sections;
export type CvEntry = { id: string; text: string };
export type CvGroup = { org?: string; orgLang?: "he" | "en"; entries: CvEntry[] };
export type CvSection = { key: SectionKey; title: string; groups: CvGroup[] };
export type CvDoc = { sections: CvSection[]; published: string[]; held: string[]; text: Record<string, string> };

const ORDER: SectionKey[] = ["summary", "experience", "skills", "education", "speaking", "awards", "community", "links"];

/** The section a fact belongs to, from `source.section` ("Experience: Sefaria", "Technical Skills", ...). */
export function sectionOf(section: string | undefined): { key: SectionKey; org?: string } | null {
  const s = (section ?? "").trim();
  const exp = /^Experience:\s*(.+)$/i.exec(s);
  if (exp) return { key: "experience", org: exp[1].trim() };
  if (/^summary$/i.test(s)) return { key: "summary" };
  if (/skills/i.test(s)) return { key: "skills" };
  if (/^education/i.test(s)) return { key: "education" };
  if (/speaking|teaching/i.test(s)) return { key: "speaking" };
  if (/^awards?$/i.test(s)) return { key: "awards" };
  if (/community/i.test(s)) return { key: "community" };
  if (/^links?$/i.test(s)) return { key: "links" };
  return null; // "Header" and anything unknown: not a CV line of its own
}

/** r7 C2: Yotam asked for every experience, so a fact marked `cvOverride: "r7-c2"` appears although its CMS status is
 * still draft. The figures and impact claims behind the hold flags are never in an overriding fact's shown text. */
export const CV_OVERRIDE = "r7-c2";

/** True when a fact may appear on the public CV. */
export const isPublicFact = (f: Pick<CvFact, "status"> & { cvOverride?: unknown }): boolean =>
  f.status === "published" || f.cvOverride === CV_OVERRIDE;

/** A fact shown only through the override while it still carries a hold flag (cvFactHeld) must not claim leadership or
 * a title the CMS marked unverified: "הוביל את" becomes "עבד על", "מוביל" is dropped (English: "led" becomes "worked on"). Published facts are untouched. */
export function softenHeldOverride(f: Pick<CvFact, "status" | "flags" | "text"> & { cvOverride?: unknown; textEn?: unknown }, locale: Locale = "he"): string {
  // The English page reads `textEn` (a faithful English rendering of `text`, content/cv-facts.json); a fact without one
  // shows its Hebrew `text` as written.
  const english = locale === "en" && typeof f.textEn === "string" && f.textEn.trim() !== "";
  const base = english ? (f.textEn as string) : f.text;
  if (f.status === "published" || f.cvOverride !== CV_OVERRIDE || !cvFactHeld(f.flags ?? [])) return base;
  return english
    ? base.replace(/\bled the /gi, "worked on the ").replace(/\bled /gi, "worked on ")
    : base.replace(/הוביל את /g, "עבד על ").replace(/ מוביל /g, " ");
}

export function buildCv(json: unknown, locale: Locale = "en"): CvDoc {
  const C = cvCopy(locale);
  const raw = (json as { facts?: unknown } | null)?.facts;
  const facts: CvFact[] = [];
  for (const r of Array.isArray(raw) ? raw : []) {
    const p = CvFact.safeParse(r);
    if (p.success) facts.push(p.data);
  }
  const published: string[] = [];
  const text: Record<string, string> = {};
  const held: string[] = [];
  const bySection = new Map<SectionKey, CvGroup[]>();
  for (const f of facts) {
    if (!isPublicFact(f)) {
      held.push(f.id);
      continue;
    }
    const where = sectionOf(f.source?.section);
    if (!where) continue;
    published.push(f.id);
    const shown = softenHeldOverride(f, locale);
    text[f.id] = shown;
    const groups = bySection.get(where.key) ?? [];
    const orgName = where.org ? C.orgs[where.org] : undefined;
    const org = where.org ? (orgName ?? where.org) : undefined;
    let g = groups.find((x) => x.org === org);
    if (!g) {
      g = { org, orgLang: where.org ? (orgName ? locale : "en") : undefined, entries: [] };
      groups.push(g);
    }
    g.entries.push({ id: f.id, text: shown });
    bySection.set(where.key, groups);
  }
  const sections = ORDER.filter((k) => bySection.has(k)).map((k) => ({ key: k, title: C.sections[k], groups: bySection.get(k)! }));
  return { sections, published, held, text };
}

/** "כישורים טכניים. צד לקוח: HTML, CSS. בדיקות: Jest." or "Technical skills. Front end: HTML, CSS. Testing: Jest." → labelled
 * lists; a part without a label stays a line. */
export function splitSkills(text: string): Array<{ label?: string; items: string[] }> {
  return text
    .split(/\.\s+(?=\S)/)
    .map((p) => p.trim().replace(/\.$/, ""))
    .filter((p) => p && !/^(כישורים( טכניים)?|technical skills|skills)$/i.test(p))
    .map((p) => {
      const i = p.indexOf(":");
      if (i < 1) return { items: [p] };
      return { label: p.slice(0, i).trim(), items: p.slice(i + 1).split(",").map((s) => s.trim()).filter(Boolean) };
    });
}

export const loadCv = (locale: Locale = "en"): CvDoc => buildCv(factsJson, locale);
