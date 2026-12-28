import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const md = readFileSync("content/pages/about.he.md", "utf8");
const he = JSON.parse(readFileSync("messages/he.json", "utf8"));

describe("about page (r7 A1-A4)", () => {
  it("has a short opening and no inline photo", () => {
    expect(md).not.toContain("![");
    expect(md).not.toContain("רשומה");
  });
  it("has its Hebrew copy under the about namespace", () => {
    for (const k of ["photoAlt", "greeting", "factsTitle", "linksTitle", "cv"]) expect(he.about[k]).toBeTruthy();
  });
  it("uses the original photo at card size", () => {
    const css = readFileSync("src/styles/about.css", "utf8");
    expect(readFileSync("src/components/about/AboutPage.tsx", "utf8")).toContain("/media/me/yotam.webp");
    expect(css).toMatch(/\.about-portrait[^}]*max-inline-size: calc\(var\(--sp-9\) \* 3\.5\)/);
  });
});

describe("about page (r8 A1)", () => {
  const comp = readFileSync("src/components/about/AboutPage.tsx", "utf8");
  it("shows the together avatar and reads both sides and the path from data", () => {
    expect(comp).toContain('<ModeFigure mode="together"');
    expect(comp).toContain('t.raw("sides")');
    expect(comp).toContain('t.raw("path.items")');
  });
  it("has one real fact and a link for each of the build and study sides", () => {
    for (const side of ["developer", "philosopher"]) {
      const s = he.about.sides[side];
      expect(s.title && s.fact && s.link).toBeTruthy();
      expect(s.href).toMatch(new RegExp(`^/${side}/`));
    }
    expect(he.about.sides.developer.fact).toContain("Claude Code");
    expect(he.about.sides.philosopher.fact).toContain("בר-אילן");
  });
  it("keeps the path to published facts only (no 2024 Bar-Ilan work, no invented role)", () => {
    const text = JSON.stringify(he.about);
    expect(Object.keys(he.about.path.items).length).toBeGreaterThanOrEqual(3);
    expect(text).not.toContain("AI-Enablement");
    expect(text).toContain("מהנדס Full Stack בספריא");
  });
});
