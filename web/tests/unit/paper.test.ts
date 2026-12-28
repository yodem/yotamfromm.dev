import { describe, expect, it } from "vitest";
// The v1 sample article body (English), inline so lib/paper.ts is tested apart from the content folder.
const V1_ARTICLE = { body: "## 1. The question\n\nThe Babylonian Talmud contains a layer of anonymous editorial voice, called the stam. Halivni and Friedman hold that the stam is late. Brody holds that some of it is earlier than the Amoraim who cite it.[^1]\n\n## 2. The method in question\n\nThe question here is whether a computational reading of the Bavli can test these views against each other.[^2]\n\n## 3. Status\n\nThis is a topic page. It names a question and does not report results.\n\n[^1]: Which works state these positions is for Yotam to fill in; see the bibliography.\n[^2]: This sample article does not report any computational results." };
import { parsePaper } from "../../src/lib/paper";

describe("parsePaper (article body -> numbered sections with side notes)", () => {
  it("numbers the sample article's sections and strips the typed numbers from the titles", async () => {
    const a = V1_ARTICLE;
    const paper = await parsePaper(a.body, "Note");
    expect(paper.sections.map((s) => s.number)).toEqual([1, 2, 3]);
    expect(paper.sections.map((s) => s.title)).toEqual(["The question", "The method in question", "Status"]);
    expect(paper.intro).toEqual([]);
  });

  it("turns each footnote reference into a numbered link and returns the note beside the block that cites it", async () => {
    const a = V1_ARTICLE;
    const paper = await parsePaper(a.body, "Note");
    const [s1, s2, s3] = paper.sections;
    expect(s1.blocks[0].html).toContain('<sup class="note-ref"><a href="#note-1" id="ref-1" aria-label="Note 1">1</a></sup>');
    expect(s1.blocks[0].notes).toHaveLength(1);
    expect(s1.blocks[0].notes[0].n).toBe(1);
    expect(s1.blocks[0].notes[0].html).toContain("bibliography");
    expect(s2.blocks[0].notes.map((n) => n.n)).toEqual([2]);
    expect(s3.blocks[0].notes).toEqual([]);
    expect(s1.blocks[0].html).not.toContain("[^1]");
  });

  it("numbers notes in reading order across the lead-in and the sections, and keeps unnumbered headings", async () => {
    const body = "Lead-in.[^a]\n\n## First\n\nOne.[^b]\n\n## Second thoughts\n\nTwo.\n\n[^a]: Note A.\n[^b]: Note B with *emphasis*.";
    const paper = await parsePaper(body, "הערה");
    expect(paper.intro).toHaveLength(1);
    expect(paper.intro[0].notes).toEqual([{ n: 1, html: "Note A." }]);
    expect(paper.sections[0].blocks[0].notes).toEqual([{ n: 2, html: "Note B with <em>emphasis</em>." }]);
    expect(paper.sections[0].blocks[0].html).toContain('aria-label="הערה 2"');
    expect(paper.sections.map((s) => [s.number, s.title])).toEqual([[1, "First"], [2, "Second thoughts"]]);
  });

  it("drops the footnote definitions from the body and tolerates a body with no notes", async () => {
    const paper = await parsePaper("## A\n\nPlain paragraph.", "Note");
    expect(paper.sections[0].blocks).toHaveLength(1);
    expect(paper.sections[0].blocks[0].notes).toEqual([]);
    expect(JSON.stringify(paper)).not.toContain("footnote");
  });
});
