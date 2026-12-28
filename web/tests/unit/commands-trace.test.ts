// r12: every command and prompt on a developer page is copied from a real source (R-DW-05); a writer may not invent one.
import { describe, expect, it } from "vitest";
import { codeLines, untracedLines } from "../../scripts/content/commands-trace.mjs";

const md = [
  "Run it:",
  "",
  "```bash",
  "$ npm install -g herdr",
  "herdr --session  work",
  "# a comment line is not a command",
  "cd ~/dev/<repo>",
  "```",
  "",
  "```prompt",
  "Before touching any of the machinery below, ask: does this goal fit",
  "```",
  "",
  "```json",
  '{ "not": "checked" }',
  "```",
].join("\n");

describe("commands-trace", () => {
  it("collects shell and prompt lines, without prompts' $ marks, comments or other languages", () => {
    expect(codeLines(md)).toEqual(["npm install -g herdr", "herdr --session work", "cd ~/dev/<repo>", "Before touching any of the machinery below, ask: does this goal fit"]);
  });
  it("passes lines found in a source, whitespace-normalised, and exempts placeholder lines", () => {
    const src = "npm   install -g herdr\nherdr --session work\n> Before touching any of the machinery below, ask: does this goal fit in";
    expect(untracedLines(md, [src])).toEqual([]);
  });
  it("fails an invented line", () => {
    expect(untracedLines(md, ["npm install -g herdr"])).toEqual(["herdr --session work", "Before touching any of the machinery below, ask: does this goal fit"]);
  });
  // review r12 round 2: fences the renderer accepts must be checked too
  it("checks indented fences, longer closing fences and unclosed fences", () => {
    const indented = "Intro.\n\n  ```bash\n  invented --flag\n  ```\n";
    const longer = "````bash\ninvented --two\n`````\n";
    const unclosed = "```bash\ninvented --three\n";
    expect(untracedLines(indented, ["nothing"])).toEqual(["invented --flag"]);
    expect(untracedLines(longer, ["nothing"])).toEqual(["invented --two"]);
    expect(untracedLines(unclosed, ["nothing"])).toEqual(["invented --three"]);
  });
});
