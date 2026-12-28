// r6 G20, G25: the CV shows only published facts without a hold flag; held facts never reach the page or the PDF;
// the portrait is the one processed photo (WebP, <= 200 KB, no EXIF/XMP).
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildCv, isPublicFact, loadCv, sectionOf, splitSkills } from "@/components/cv/cv-data";
import { CV_COPY, cvCopy } from "@/components/cv/copy";
import { buildTimeline, TIMELINE } from "@/components/cv/timeline";
import { cvMarkdown, renderCvPdf } from "@/components/cv/pdf";
import { PERSON } from "@/lib/seo/config";
import { personNode } from "@/lib/seo/jsonld";
import HE_JSON from "../../messages/he.json";
import EN_JSON from "../../messages/en.json";

const real = JSON.parse(fs.readFileSync(path.join(process.cwd(), "content", "cv-facts.json"), "utf8"));
const fact = (id: string, status: string, flags: string[], section: string, text = `טקסט ${id}`) => ({
  id, text, status, cv: "fs", source: { section }, flags,
});

describe("cv facts: the publish rule", () => {
  it("shows a fact only when it is published; drafts never appear, whatever their flags", () => {
    expect(isPublicFact({ status: "published" })).toBe(true);
    expect(isPublicFact({ status: "draft" })).toBe(false);
    const cv = buildCv({
      facts: [
        fact("a-1", "draft", ["source-disputed"], "Summary", "סוד"),
        fact("a-2", "published", [], "Summary", "גלוי"),
        fact("a-3", "draft", [], "Summary", "טיוטה"),
        // a flagged fact Yotam published from the CMS after checking it (bulk publish with "checked")
        fact("a-4", "published", ["number-needs-check"], "Summary", "נבדק"),
      ],
    }, "he");
    const texts = cv.sections.flatMap((s) => s.groups.flatMap((g) => g.entries.map((e) => e.text)));
    expect(texts).toEqual(["גלוי", "נבדק"]);
    expect(cv.held).toEqual(["a-1", "a-3"]);
  });

  it("groups experience per organisation, in Hebrew, and drops empty sections", () => {
    const cv = buildCv({
      facts: [
        fact("e-1", "published", [], "Experience: IDF, Intelligence"),
        fact("e-2", "published", [], "Experience: IDF, Intelligence"),
        fact("e-3", "published", [], "Experience: Some Lab"),
        fact("h-1", "published", [], "Header"),
      ],
    }, "he");
    expect(cv.sections.map((s) => s.key)).toEqual(["experience"]);
    const groups = cv.sections[0].groups;
    expect(groups.map((g) => [g.org, g.orgLang, g.entries.length])).toEqual([["צה״ל, מודיעין", "he", 2], ["Some Lab", "en", 1]]);
  });

  it("the English CV (the developer section) shows `textEn`, falls back to the Hebrew `text`, and names organisations in English", () => {
    const cv = buildCv({
      facts: [
        { ...fact("e-1", "published", [], "Experience: IDF, Intelligence", "עברית"), textEn: "English one" },
        fact("e-2", "published", [], "Experience: IDF, Intelligence", "אין תרגום"),
        fact("e-3", "published", [], "Experience: Some Lab"),
      ],
    });
    const groups = cv.sections[0].groups;
    expect(groups.map((g) => [g.org, g.entries.map((e) => e.text)])).toEqual([
      ["IDF, Intelligence", ["English one", "אין תרגום"]],
      ["Some Lab", ["טקסט e-3"]],
    ]);
    expect(cv.sections[0].title).toBe("Experience");
  });

  it("maps the source sections", () => {
    expect(sectionOf("Technical Skills")?.key).toBe("skills");
    expect(sectionOf("Education & Training")?.key).toBe("education");
    expect(sectionOf("Speaking & Teaching")?.key).toBe("speaking");
    expect(sectionOf("Community Involvement")?.key).toBe("community");
    expect(sectionOf("Header")).toBeNull();
  });

  it("splits the English skills line too, dropping its heading", () => {
    expect(splitSkills("Technical skills. Front end: HTML, CSS. DevOps: Git, Docker.")).toEqual([
      { label: "Front end", items: ["HTML", "CSS"] },
      { label: "DevOps", items: ["Git", "Docker"] },
    ]);
  });

  it("splits the skills line into labelled lists", () => {
    expect(splitSkills("כישורים טכניים. צד לקוח: HTML, CSS. DevOps: Git, Docker.")).toEqual([
      { label: "צד לקוח", items: ["HTML", "CSS"] },
      { label: "DevOps", items: ["Git", "Docker"] },
    ]);
  });
});

describe("cv facts: the real file (G25)", () => {
  const facts: Array<{ id: string; text: string; status: string; flags: string[]; cvOverride?: string }> = real.facts;

  it("only the r7 overrides and published facts are shown; the inflated figures and impact claims stay out (C2)", () => {
    const shown = new Set(loadCv("he").published);
    // facts whose flagged figure or impact claim must never reach the page or the PDF
    for (const id of ["fs-01-headline", "ai-02-summary", "ai-03-summary-scale", "ai-06-sefaria-llm", "ai-08-sefaria-eval", "ai-12-biu-talmud", "ai-13-biu-second-temple", "ai-14-biu-academic-writer", "ai-15-biu-skills", "fs-05-idf-impact", "fs-07-idf-techlead", "fs-09-sheba-impact"])
      expect(shown.has(id), id).toBe(false);
    const all = loadCv("he").sections.flatMap((x) => x.groups.flatMap((g) => g.entries.map((e) => e.text))).join("\n");
    expect(all).not.toMatch(/מיליונ|26 שנות|5 שנות|45,679|3,015/);
    for (const f of facts.filter((x: { cvOverride?: string }) => x.cvOverride)) expect(f.status).toBe("draft");
  });

  it("overridden facts that still carry a hold flag never claim leadership (r7 C2 review)", () => {
    const cv = loadCv("he");
    for (const f of facts.filter((x) => x.cvOverride && x.status === "draft" && x.flags.length)) {
      if (cv.text[f.id]) expect(cv.text[f.id], f.id).not.toMatch(/הוביל|מוביל/);
    }
    expect(cv.text["fs-08-sheba"]).toContain("עבד על פיתוחה");
    expect(cv.text["ai-11-biu-lead"]).toBeUndefined();
    // the English page softens the same fact the same way
    const en = loadCv("en");
    for (const f of facts.filter((x) => x.cvOverride && x.status === "draft" && x.flags.length)) {
      if (en.text[f.id]) expect(en.text[f.id], f.id).not.toMatch(/\bled\b|\bleads?\b/i);
    }
    expect(en.text["fs-08-sheba"]).toContain("worked on the development of");
  });

  it("every fact the English CV shows has an English rendering, with no Hebrew letter and its figures kept (r12)", () => {
    const en = loadCv("en");
    const he = loadCv("he");
    expect(en.published).toEqual(he.published);
    for (const id of en.published) {
      expect(en.text[id], id).toBeTruthy();
      expect(en.text[id], id).not.toMatch(/[\u0590-\u05FF]/);
      // every number in the Hebrew text is in the English one (years, counts, versions)
      for (const n of he.text[id].match(/\d[\d,.]*/g) ?? []) expect(en.text[id], `${id}: ${n}`).toContain(n.replace(/[.,]$/, ""));
    }
    const all = en.sections.flatMap((x) => x.groups.flatMap((g) => [g.org ?? "", ...g.entries.map((e) => e.text)])).join("\n");
    expect(all).not.toMatch(/[\u0590-\u05FF]/);
  });

  it("every timeline fact exists, is shown, and the order is newest first", () => {
    const cv = loadCv("he");
    const entries = buildTimeline(cv, "he");
    expect(entries.length).toBe(TIMELINE.length);
    for (const d of TIMELINE) for (const id of d.facts) expect(cv.text[id], `${d.id}:${id}`).toBeTruthy();
    for (const e of entries) {
      expect(e.role && e.org && e.dates && e.blurb, e.id).toBeTruthy();
      expect(e.details.length, e.id).toBeGreaterThan(0);
    }
    const years = TIMELINE.filter((d) => d.year !== null).map((d) => d.year as number);
    expect(years).toEqual([...years].sort((a, b) => b - a));
    expect(entries.filter((e) => e.current).map((e) => e.id)).toEqual(["sefaria", "biu-ba"]);
  });

  it("new r7 facts carry a source file id and no hold flag", () => {
    for (const f of facts.filter((x) => x.id.startsWith("r7-"))) {
      expect(f.status).toBe("published");
      expect((f as unknown as { source: { fileId: string } }).source.fileId).toBeTruthy();
    }
  });

  it("the timeline copy has no forbidden word", () => {
    expect(JSON.stringify(cvCopy("he"))).not.toContain("רשומ");
  });

  it("the English timeline has every entry in English: role, organisation, dates, summary and details (r12)", () => {
    const entries = buildTimeline(loadCv("en"));
    expect(entries.length).toBe(TIMELINE.length);
    for (const e of entries) {
      for (const text of [e.role, e.org, e.dates, e.blurb, ...e.details, ...e.tags, ...e.links.map((l) => l.label)])
        expect(text, `${e.id}: ${text}`).not.toMatch(/[\u0590-\u05FF]/);
    }
  });
});

describe("r8 CV items (C1-C6)", () => {
  const cv = loadCv("he");
  const entries = buildTimeline(cv, "he");
  const byId = (id: string) => entries.find((e) => e.id === id)!;
  const detail = (id: string) => byId(id).details.join("\n");

  it("C1: no Bar-Ilan work entry anywhere (timeline, CV sections, PDF Markdown)", () => {
    expect(entries.filter((e) => e.org.includes("בר-אילן") && e.kind === "work")).toEqual([]);
    expect(TIMELINE.some((d) => d.id === "biu-work")).toBe(false);
    const shown = cv.sections.flatMap((x) => x.groups.flatMap((g) => g.entries.map((e) => e.text))).join("\n");
    expect(shown).not.toMatch(/AI-Enablement|מהנדס AI/);
    expect(cvMarkdown(cv, [], "x")).not.toMatch(/AI-Enablement/);
    expect(cv.published).not.toContain("ai-10-biu-role");
    expect(cv.published).not.toContain("ai-11-biu-lead");
  });

  it("C1: the role string is identical in the CV copy, the employer line and the JSON-LD", () => {
    const role = "מהנדס Full Stack בספריא";
    expect(cvCopy("he").currentRole).toBe(role);
    expect(HE_JSON.employer.line).toBe(role);
    expect(PERSON.jobTitle).toBe(role);
    expect(personNode().jobTitle).toBe(role);
    expect(`${byId("sefaria").role} ${byId("sefaria").org.replace(/^/, "ב")}`).toBe(role);
    expect(HE_JSON.employer.line).not.toMatch(/Senior/);
    // the English pages say the same role in English, identically in the CV copy, the employer line and the JSON-LD
    const roleEn = "Full Stack Engineer at Sefaria";
    expect(CV_COPY.currentRole).toBe(roleEn);
    expect(EN_JSON.employer.line).toBe(roleEn);
    expect(PERSON.jobTitleEn).toBe(roleEn);
    expect(personNode({}, "en").jobTitle).toBe(roleEn);
  });

  it("C2: the B.A. entry carries the rector's prize, not the faculty honors line (r10: modest), and what he studies", () => {
    expect(byId("biu-ba").kind).toBe("education");
    expect(detail("biu-ba")).not.toContain("מצטייני הפקולטה לשנה״ל תשפ״ה");
    expect(detail("biu-ba")).toContain("תנ״ך, תלמוד ופילוסופיה יהודית");
    expect(detail("biu-ba")).toContain("פרס הרקטור על מצוינות בלימודים לתואר ראשון לשנת תשפ״ו");
  });

  it("C3: Sheba is tagged as volunteering; every entry has details", () => {
    expect(byId("sheba").tags).toEqual(["התנדבות"]);
    expect(entries.filter((e) => e.id !== "sheba").every((e) => e.tags.length === 0)).toBe(true);
    expect(detail("sheba")).toContain("התנדבות");
    for (const e of entries) expect(e.details.length, e.id).toBeGreaterThan(0);
  });

  it("C4: compulsory service from December 2019, 2 years 8 months, sergeant, combat engineering milestones", () => {
    const e = byId("service");
    expect(e.kind).toBe("army");
    expect(e.dates).toContain("דצמבר 2019");
    expect(e.dates).toContain("שנתיים ו-8 חודשים");
    expect(e.role).toContain("סמל");
    expect(detail("service")).toMatch(/דצמבר 2019/);
    expect(detail("service")).toContain("הכשרת לוחם בהנדסה קרבית, חייל מצטיין, 2020");
    expect(detail("service")).toContain("קורס מ״כים");
    // Yotam's answer (2026-10-25): career service from 2022, no end year given, so a start only and no "now" badge
    expect(byId("idf").role).toMatch(/^שירות קבע, מודיעין/);
    expect(byId("idf").dates).not.toMatch(/עד היום/);
    expect(byId("idf").current).toBeFalsy();
    expect(byId("idf").year).toBe("2022");
    // r9: Yotam, 2026-10-25: the career service ended when Sefaria started (2025).
    expect(byId("idf").dates).toBe("2022 עד 2025");
  });

  it("C5/C6: the Red Hat VR entry, 2015-2018, ROSVR -> HeartstoneVR -> Loki with public links", () => {
    const e = byId("redhat-vr");
    expect(e.dates).toBe("2015 עד 2018");
    const d = detail("redhat-vr");
    expect(d).toContain("כתלמיד תיכון");
    expect(d).toContain("עובד Red Hat");
    expect(d.indexOf("ROSVR")).toBeLessThan(d.indexOf("HeartstoneVR"));
    expect(d.indexOf("HeartstoneVR")).toBeLessThan(d.indexOf("Project Loki"));
    for (const w of ["BabylonJS", "LeapJS", "Leap Motion", "הטלפון"]) expect(d).toContain(w);
    const ext = e.links.filter((l) => l.external).map((l) => l.href);
    expect(ext).toEqual(["https://github.com/RedHat-Israel/rosvr", "https://github.com/ByfrostVR/HeartstoneVR", "https://github.com/yodem/Project_Loki"]);
    expect(JSON.stringify(e)).not.toMatch(/redhat\.com|orchestration|vr-flying|Express/);
  });

  it("C5: the Raanana makerspace plan was not carried out because he was drafted", () => {
    expect(byId("makerspace").blurb).toContain("גויס");
    expect(detail("makerspace")).toContain("לא יצאה לפועל כי יותם גויס");
  });
});

describe("the portrait (G20)", () => {
  const file = path.join(process.cwd(), "public", "media", "me", "yotam.webp");
  it("is one WebP under 200 KB with no EXIF or XMP chunk", () => {
    const buf = fs.readFileSync(file);
    expect(buf.length).toBeLessThanOrEqual(200 * 1024);
    expect(buf.subarray(0, 4).toString("latin1")).toBe("RIFF");
    expect(buf.subarray(8, 12).toString("latin1")).toBe("WEBP");
    const text = buf.toString("latin1");
    expect(text.includes("EXIF")).toBe(false);
    expect(text.includes("XMP ")).toBe(false);
  });

  it("is the only file under public/media/me, and no original JPEG is in the repo's public folder", () => {
    expect(fs.readdirSync(path.dirname(file))).toEqual(["yotam.webp"]);
    const walk = (d: string): string[] =>
      fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [e.name]));
    expect(walk(path.join(process.cwd(), "public")).filter((n) => /^DSC_/i.test(n))).toEqual([]);
  });

  it("has the name as its alt, in the page's language", () => {
    expect(cvCopy("he").portraitAlt).toBe("יותם פרום");
    expect(CV_COPY.portraitAlt).toBe("Yotam Fromm");
  });
});

describe("the CV PDF (G25)", { timeout: 30_000 }, () => {
  it("the Markdown holds exactly the published facts and the projects", () => {
    const cv = buildCv({ facts: [fact("s-1", "published", [], "Summary", "גלוי"), fact("s-2", "draft", ["source-disputed"], "Summary", "סוד")] }, "he");
    const md = cvMarkdown(cv, [{ title: "פרויקט", summary: "תיאור", url: "/developer/projects/p/" }], "Engineer");
    expect(md).toContain("גלוי");
    expect(md).not.toContain("סוד");
    expect(md).toContain("**פרויקט**: תיאור");
  });

  it("renders a real PDF from the published CV", async () => {
    const pdf = await renderCvPdf(loadCv(), [], "Engineer", "https://example.test");
    expect(pdf).not.toBeNull();
    expect(Buffer.from(pdf!).subarray(0, 5).toString("latin1")).toBe("%PDF-");
  });

  it("is an English, left-to-right document (r12)", async () => {
    const pdf = Buffer.from((await renderCvPdf(loadCv(), [], "Engineer", "https://example.test"))!).toString("latin1");
    expect(pdf).toContain("/Lang (en-US)");
    expect(pdf).toContain("/Direction /L2R");
    expect(cvMarkdown(loadCv(), [], "Engineer")).toContain("# Yotam Fromm: CV");
  });
});
