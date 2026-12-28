import { describe, expect, it } from "vitest";
import { codeLabel, joinPromptLines, shapeDevBody } from "@/components/developer/read/shape";
import { renderMarkdown } from "@/lib/markdown";

describe("joinPromptLines (r12 B: prompts reflow on a phone)", () => {
  it("joins hard-wrapped lines inside a paragraph", () => {
    expect(joinPromptLines("Before touching any of the\nmachinery below, ask: does\nthis fit?")).toBe("Before touching any of the machinery below, ask: does this fit?");
  });
  it("keeps blank lines, list items, headings, quotes and indented lines on their own lines", () => {
    const src = "# T1: a title\n\nIn a file, make\ndispatch use it:\n\n- one item\n  indented continuation\n- two\n1. first\n> quoted\nafter quote\n\nLast para\nends here.";
    expect(joinPromptLines(src)).toBe(
      "# T1: a title\n\nIn a file, make dispatch use it:\n\n- one item\n  indented continuation\n- two\n1. first\n> quoted after quote\n\nLast para ends here.",
    );
  });
  it("does not join a line onto a heading", () => {
    expect(joinPromptLines("## Rubric\nScore each finding.")).toBe("## Rubric\nScore each finding.");
  });
  it("treats an escaped quote marker (&gt;) as its own line", () => {
    expect(joinPromptLines("text\n&gt; quote")).toBe("text\n&gt; quote");
  });
  it("leaves text without single line breaks untouched", () => {
    expect(joinPromptLines("one\n\ntwo")).toBe("one\n\ntwo");
  });
});

describe("shapeDevBody", () => {
  it("shows a prompt joined and keeps the original text, exactly, for the copy button", async () => {
    const md = "Intro.\n\n```prompt\nMake the visible\ntest pass: <test file>.\n\n- keep it green\n```\n\n```bash\nnpm ci\nnpm test\n```\n";
    const { html } = shapeDevBody(await renderMarkdown(md, "en"));
    expect(html).toContain('<code class="language-prompt">Make the visible test pass: &#x3C;test file>.\n\n- keep it green\n</code>');
    expect(html).toContain('<code class="dr-code-src" hidden>Make the visible\ntest pass: &#x3C;test file>.\n\n- keep it green\n</code>');
    // terminal blocks are never joined and have no hidden copy
    expect(html).toContain('<code class="language-bash">npm ci\nnpm test\n</code>');
    expect(html.match(/dr-code-src/g)?.length).toBe(1);
  });
  it("labels fences and gives headings ids and anchors", async () => {
    expect(codeLabel("sh").label).toBe("Terminal");
    expect(codeLabel("prompt").kind).toBe("prompt");
    expect(codeLabel("python").label).toBe("Python");
    const { html, chapters } = shapeDevBody(await renderMarkdown("## What I read first\n\nx\n\n## Two\n\ny", "en"));
    expect(chapters.map((c) => c.id)).toEqual(["what-i-read-first", "two"]);
    expect(html).toContain('href="#what-i-read-first"');
  });
});
