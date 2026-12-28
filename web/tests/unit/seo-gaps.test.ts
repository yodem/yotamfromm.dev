// r8 G4 (R-TE-12): the gaps round 7 left. (c) the role string in the JSON-LD is the full-stack wording, the same as
// the CV; (d) title <= 60 and description 70-160 on sampled routes, through fitTitle/fitDescription.
import { describe, expect, it } from "vitest";
import messages from "../../messages/he.json";
import { getPublished } from "../../src/lib/items";
import { DESC_MAX, DESC_MIN, fitDescription, fitTitle, TITLE_MAX } from "../../src/lib/seo/fit";
import { articleNode, pageGraph, personNode, serializeJsonLd, siteGraph } from "../../src/lib/seo/jsonld";
import { PERSON } from "../../src/lib/seo/config";
import { SITE_NAME } from "../../src/lib/site";

describe("JSON-LD role (O11: identical entity facts everywhere)", () => {
  const ROLE = "מהנדס Full Stack בספריא";

  it("the Person's jobTitle is the full-stack wording, equal to cv.currentRole", () => {
    expect(PERSON.jobTitle).toBe(ROLE);
    expect(messages.cv.currentRole).toBe(ROLE);
    expect(personNode().jobTitle).toBe(ROLE);
    const g = JSON.parse(serializeJsonLd(siteGraph()))["@graph"] as Record<string, unknown>[];
    expect(g.find((n) => n["@type"] === "Person")!.jobTitle).toBe(ROLE);
  });

  it("no JSON-LD document names the old title", () => {
    const docs = [siteGraph(), pageGraph(articleNode({ path: "/x/", headline: "כותרת", type: "BlogPosting", datePublished: "2026-10-01" }))];
    for (const d of docs) expect(serializeJsonLd(d)).not.toMatch(/Senior|Software Engineer|מהנדס תוכנה בכיר/);
  });
});

describe("title and description limits", () => {
  it("fitTitle keeps '<title> | <site>' within 60 characters, cutting at a word", () => {
    expect(fitTitle("אודות", SITE_NAME)).toBe("אודות");
    const long = "שערים דטרמיניסטיים במקום שיפוט של מודל בתהליכי עבודה סוכניים ארוכים מאוד";
    const t = fitTitle(long, SITE_NAME);
    expect(`${t} | ${SITE_NAME}`.length).toBeLessThanOrEqual(TITLE_MAX);
    expect(t.endsWith("…")).toBe(true);
    expect(long.startsWith(t.slice(0, -1))).toBe(true);
  });

  it("fitDescription pads a thin summary with the site sentence and cuts a long one", () => {
    const thin = fitDescription("כתבו לי כמה שורות.", "x");
    expect(thin.length).toBeGreaterThanOrEqual(DESC_MIN);
    expect(thin.length).toBeLessThanOrEqual(DESC_MAX);
    expect(thin.startsWith("כתבו לי כמה שורות.")).toBe(true);
    expect(fitDescription(undefined, "תיאור חלופי")).toContain("תיאור חלופי");
    const long = fitDescription("מילה ".repeat(80), "x");
    expect(long.length).toBeLessThanOrEqual(DESC_MAX);
    const ok = "ש".repeat(100);
    expect(fitDescription(ok, "x")).toBe(ok);
  });

  it("every published item and every sampled static page lands inside the limits after fitting", () => {
    const pages: { title: string; description?: string }[] = [
      ...getPublished().map((i) => ({ title: i.title, description: i.summary || i.abstract })),
      { title: "אודות", description: "אדם אחד, שני שולחנות." },
      { title: "צור קשר", description: "כתבו לי כמה שורות. אני קורא כל הודעה." },
      { title: "פרויקטים", description: "כל הפרויקטים, כל אחד עם העמוד שלו." },
      { title: "פרטיות", description: "מה האתר שומר, ומה הוא לא שומר." },
    ];
    for (const p of pages) {
      const t = fitTitle(p.title, SITE_NAME);
      expect(`${t} | ${SITE_NAME}`.length, p.title).toBeLessThanOrEqual(TITLE_MAX);
      const d = fitDescription(p.description, p.title);
      expect(d.length, p.title).toBeGreaterThanOrEqual(DESC_MIN);
      expect(d.length, p.title).toBeLessThanOrEqual(DESC_MAX);
    }
  });
});
