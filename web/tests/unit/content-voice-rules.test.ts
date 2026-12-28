// The voice files and the /content steps must give one order for each kind of piece. Each case reads what a draft
// of that kind reads: the router, phases/draft.md and the mode's voice file.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { checksFor } from "../../scripts/content/cite-pass";

const root = path.resolve(__dirname, "../../..");
const file = (p: string) => readFileSync(path.join(root, p), "utf8");
const flat = (s: string) => s.replace(/\s+/g, " ");
const skill = file(".claude/skills/content/SKILL.md");
const draft = file(".claude/skills/content/phases/draft.md");
const assembled = (mode: string) => flat([skill, draft, file(`voice/${mode}.md`)].join("\n"));
const philosopher = flat(file("voice/philosopher.md"));

describe("/content instructions per kind of piece", () => {
  it("developer: English, left to right, facts check, commands on How I work pages", () => {
    const text = assembled("developer");
    expect(text).toContain("English for developer (`lang: en`, left to right)");
    expect(text).toContain("The LinkedIn post that points to one is in > Hebrew.");
    expect(text).toContain('"How I work" pages and project pages carry the commands to copy');
    expect(text).not.toContain("## Hebrew register");
    expect(text).not.toContain("R-DW-13");
    expect(checksFor("developer")).toEqual({ citations: false, facts: true });
  });
  it("Hebrew article: claim phrases allowed, citations checked", () => {
    expect(assembled("philosopher")).toContain("Hebrew for philosopher and together (`lang: he`, right to left)");
    expect(philosopher).toContain("אבקש לטעון, לטענתי and ארצה לעמוד עליה are for articles only");
    expect(checksFor("philosopher")).toEqual({ citations: true, facts: false });
  });
  it("Hebrew post: claim stated plainly", () => {
    expect(philosopher).toContain("**In a post** the claim is stated plainly, with לדעתי where needed");
  });
  it("parasha post: no claim words", () => {
    expect(philosopher).toContain("**Not in a parasha post:**");
    expect(philosopher).toContain("no claim words");
  });
  it("no mode asks for a ring ending", () => {
    for (const mode of ["philosopher", "together", "developer"]) {
      expect(assembled(mode)).not.toContain("a ring ending");
      expect(assembled(mode)).not.toContain("כאן נסגר המעגל שנפתח");
    }
    expect(flat(file("voice/together.md"))).toContain("a summary of the whole move, never a return to the opening question");
    expect(checksFor("together")).toEqual({ citations: true, facts: true });
  });
  it("names no connector tool that is not there, and gives a fallback", () => {
    const sources = flat(file(".claude/skills/content/phases/sources.md"));
    expect(sources).not.toContain("text_search");
    expect(sources).toContain("If there is no connector or no such tool, read the API");
  });
  it("the image alt, the thesis and the working title are in the language of the post", () => {
    const phase = (name: string) => flat(file(`.claude/skills/content/phases/${name}.md`));
    expect(phase("image")).toContain('"alt" (describing the image; English for a developer post');
    expect(phase("image")).not.toContain('"alt" (Hebrew');
    expect(phase("thesis")).toContain("an English paragraph in a developer post, Hebrew in every other mode");
    expect(phase("thesis")).not.toContain("one tight, correct Hebrew");
    expect(phase("thesis")).not.toContain("simple, serious written Hebrew");
    expect(flat(draft)).toContain("in a developer post that is the English paragraph, unchanged");
    expect(phase("ideate")).toContain("a working title in the language of the post");
    expect(phase("ideate")).not.toContain("a Hebrew working title");
  });
  it("Facebook has no fixed closing line", () => {
    expect(flat(file(".claude/skills/content/phases/social.md"))).not.toContain("the fixed closing line");
  });
});
