import { describe, expect, it } from "vitest";
import { shapeBody } from "@/components/philosopher/body";
import { renderMarkdown } from "@/lib/markdown";

const words = (n: number) => Array.from({ length: n }, () => "מילה").join(" ");

describe("shapeBody: chapters from the article's own headings (P4)", () => {
  it("h1-level chapters become h2 chapters with anchors; their h2 subsections become h3", async () => {
    const md = `# **מבוא**\n\n${words(400)}\n\n# שיטתו\n\n${words(200)}\n\n# ביבליוגרפיה\n\n## **מקורות ראשוניים**\n\nא\n\n## מחקרים\n\nב\n`;
    const b = shapeBody(await renderMarkdown(md, "he"), "כותרת אחרת");
    expect(b.chapters.map((c) => c.text)).toEqual(["מבוא", "שיטתו", "ביבליוגרפיה"]);
    expect(b.chapters.map((c) => c.id)).toEqual(["part-1", "part-2", "part-3"]);
    expect(b.chapters[2].children.map((c) => [c.id, c.text])).toEqual([
      ["part-3-1", "מקורות ראשוניים"],
      ["part-3-2", "מחקרים"],
    ]);
    expect(b.html).not.toMatch(/<h1/);
    expect(b.html).toContain('<h2 id="part-1"><strong>מבוא</strong></h2>');
    expect(b.html).toContain('<h3 id="part-3-1">');
    expect(b.chapters[0].minutes).toBe(2);
    expect(b.chapters[1].minutes).toBe(1);
  });

  it("a leading heading that repeats the title is dropped, and empty headings vanish", async () => {
    const md = `# **בין בלעם למשה**\n\n## המבוא\n\nטקסט\n\n## \n\n## סיום\n\nטקסט\n`;
    const b = shapeBody(await renderMarkdown(md, "he"), "בין בלעם למשה");
    expect(b.chapters.map((c) => c.text)).toEqual(["המבוא", "סיום"]);
    expect(b.html).not.toContain("בין בלעם למשה");
    expect(b.html).not.toMatch(/<h\d[^>]*>\s*<\/h\d>/);
  });

  it("keeps a top heading that differs from the title, and h2-level bodies stay h2", async () => {
    const md = `## א\n\nx\n\n### א1\n\ny\n\n## ב\n\nz\n`;
    const b = shapeBody(await renderMarkdown(md, "he"), "כותרת");
    expect(b.chapters.map((c) => c.text)).toEqual(["א", "ב"]);
    expect(b.chapters[0].children.map((c) => c.text)).toEqual(["א1"]);
    expect(b.headings.map((h) => h.id)).toEqual(["part-1", "part-2"]);
  });

  it("splits off the footnotes and keeps footnote marks out of chapter names", async () => {
    const md = `## פרק[^1]\n\nטקסט[^1]\n\n## עוד\n\nטקסט\n\n[^1]: הערה.\n`;
    const b = shapeBody(await renderMarkdown(md, "he"), "x");
    expect(b.notes).toContain("data-footnotes");
    expect(b.html).not.toContain("data-footnotes");
    expect(b.chapters[0].text).toBe("פרק");
  });

  it("no headings: no chapters", async () => {
    const b = shapeBody(await renderMarkdown("רק פסקה.", "he"), "x");
    expect(b.chapters).toEqual([]);
    expect(b.notes).toBeNull();
  });
});
