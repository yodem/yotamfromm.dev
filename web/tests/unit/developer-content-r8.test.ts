import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { describe, expect, it } from "vitest";

// R8 B4: the developer project stories (R-CT-14), the hidden projects (R-SS-21) and the design posts (R-CT-15).
const DIR = path.join(process.cwd(), "content", "items", "developer");
const files = fs.readdirSync(DIR).filter((f) => f.endsWith(".md"));
const read = (slug: string) => matter(fs.readFileSync(path.join(DIR, `${slug}.md`), "utf8"));
const all = files.map((f) => ({ slug: f.replace(/\.md$/, ""), ...matter(fs.readFileSync(path.join(DIR, f), "utf8")) }));
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
// the three hidden projects went to content/trash (Yotam, admin, 2026-11-05); any item marked hidden later is checked the same way
const HIDDEN = all.filter((i) => i.data.hidden === true).map((i) => i.slug);
const OUTCOMES = ["shipped", "active", "paused", "failed"];

describe("hidden projects (D5 data)", () => {
  it("are drafts, so every public surface that lists published items drops them", () => {
    for (const s of HIDDEN) expect(read(s).data.status, s).toBe("draft");
  });
  it("no published item mentions a hidden slug", () => {
    for (const i of all.filter((x) => x.data.status === "published")) {
      for (const s of HIDDEN) expect(i.content.includes(s), `${i.slug} -> ${s}`).toBe(false);
    }
  });
});

describe("project stories (D4)", () => {
  const projects = all.filter((i) => i.data.type === "project" && i.data.status === "published");
  it("every published project has an outcome", () => {
    for (const p of projects) expect(OUTCOMES, p.slug).toContain(p.data.outcome);
  });
  it("each story has at least 60 words and 3 specific facts (numbers or dates)", () => {
    for (const p of projects) {
      expect(words(p.content), p.slug).toBeGreaterThanOrEqual(60);
      const facts = p.content.match(/\d[\d.,]*/g) ?? [];
      expect(facts.length, p.slug).toBeGreaterThanOrEqual(3);
    }
  });
  it("failures are stated plainly: ALE, orchestration and the unfinished NLI server", () => {
    expect(read("agentic-label-engineering").data.outcome).toBe("failed");
    expect(read("orchestration").data.outcome).toBe("failed");
    expect(read("nli-newspapers-mcp").content).toContain("Cloudflare");
    expect(read("agentic-label-engineering").content).toMatch(/53 minutes/);
  });
  it("links only to public pages; the private repos and the redhat address never appear", () => {
    for (const i of all) {
      expect(i.content, i.slug).not.toMatch(/github\.com\/yodem\/(orchestration|vr-flying)\b/);
      expect(i.content, i.slug).not.toMatch(/redhat\.com/i);
    }
    // r12: the English page may link public repos in its further reading (checked public 2026-10-27); never the private one
    const links = read("orchestration").content.match(/https?:\/\/[^\s)`"]+/g) ?? [];
    expect(links.filter((u) => !/^https:\/\/github\.com\/(yonatangross\/orchestkit|yodem\/agentic-label-engineering)\b/.test(u))).toEqual([]);
  });
  it("drops the two unsupported claims", () => {
    expect(read("agentic-label-engineering").content).not.toMatch(/7 מתוך 9/);
    expect(read("anki").content).not.toMatch(/EPUB ל-Markdown/);
  });
});

describe("design posts (D8)", () => {
  const posts = ["design-ab-stitch", "design-ab-trove", "design-bakeoff-five-routes"];
  // r11: the posts are prose now (no "flow" heading, no numbered steps); they keep the length, the opening summary and
  // the numbers table, and the flow is told in the paragraphs
  it("are at least 600 words, open with a summary and keep a numbers table", () => {
    for (const s of posts) {
      const { content } = read(s);
      expect(words(content), s).toBeGreaterThanOrEqual(600);
      expect(content, s).toMatch(/^\|.*\|\s*$/m);
      expect(content.split("\n\n")[0].length, s).toBeGreaterThan(80);
    }
  });
  it("the Stitch post carries both corrections", () => {
    const { content } = read("design-ab-stitch");
    expect(content).toMatch(/one screen of the seven that c-1 asked for/);
    expect(content).toMatch(/kept running on Stitch's side/);
    expect(content).toMatch(/Trove/);
  });
  it("every post is marked as AI assisted", () => {
    for (const p of all.filter((i) => i.data.type === "post")) expect(p.data.aiAssisted, p.slug).toBe(true);
  });
  it("the honest AI label does not claim an edit", () => {
    const he = JSON.parse(fs.readFileSync(path.join(process.cwd(), "messages", "he.json"), "utf8"));
    expect(he.seo.aiAssisted).toBe("נכתב בסיוע AI מתוך יומני הניסוי של יותם");
    expect(he.seo.aiAssisted).not.toMatch(/נערך/);
  });
});
