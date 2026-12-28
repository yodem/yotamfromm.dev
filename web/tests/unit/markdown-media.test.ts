import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";
import rehypeSafeUrls from "../../src/lib/safe-urls";
import { rehypeAutoDir, rehypeFocusablePre, renderMarkdown } from "../../src/lib/markdown";
import { youtubeId } from "../../src/lib/rehype-media";
import { shapeBody } from "../../src/components/philosopher/body";

// the pipeline as it was before body media: the reference for "a body with no media renders the same"
async function before(body: string, lang: "he" | "en" = "en") {
  const file = await remark()
    .use(remarkGfm)
    .use(remarkRehype, {
      footnoteLabel: lang === "he" ? "הערות שוליים" : "Footnotes",
      footnoteBackLabel: lang === "he" ? "חזרה לטקסט" : "Back to content",
    })
    .use(rehypeSafeUrls)
    .use(rehypeFocusablePre)
    .use(lang === "en" ? rehypeAutoDir : () => undefined)
    .use(rehypeStringify)
    .process(body);
  return String(file);
}

describe("body media", () => {
  it("an image under /media/ becomes a figure with a caption", async () => {
    const html = await renderMarkdown("First.\n\n![The desk at night](/media/x/desk.webp)\n\nSecond.", "he");
    expect(html).toContain('<figure class="media-figure media-image"><img src="/media/x/desk.webp" alt="The desk at night" loading="lazy" decoding="async"><figcaption>The desk at night</figcaption></figure>');
  });
  it("an empty caption gives no figcaption", async () => {
    const html = await renderMarkdown("First.\n\n![](/media/x/desk.png)");
    expect(html).toContain('<img src="/media/x/desk.png" alt="" loading="lazy" decoding="async">');
    expect(html).not.toContain("figcaption");
  });
  it("mp4 and webm become a video", async () => {
    for (const ext of ["mp4", "webm"]) {
      const html = await renderMarkdown(`First.\n\n![A demo](/media/x/demo.${ext})`, "he");
      expect(html).toMatch(new RegExp(`<video src="/media/x/demo.${ext}" controls preload="metadata" playsinline aria-label="A demo"></video><figcaption>A demo</figcaption>`));
    }
  });
  it("a YouTube URL alone becomes a nocookie iframe", async () => {
    for (const url of ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://youtu.be/dQw4w9WgXcQ", "https://www.youtube.com/shorts/dQw4w9WgXcQ"]) {
      const html = await renderMarkdown(`First.\n\n${url}\n\nAfter.`);
      expect(html).toContain('<div class="media-frame"><iframe src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"');
      expect(html).toContain('loading="lazy"');
      expect(html).toContain('title="YouTube"');
      expect(html).toContain('allow="accelerometer; encrypted-media; picture-in-picture"');
      expect(html).toContain("allowfullscreen");
    }
  });
  it("a YouTube image form carries the caption as title", async () => {
    const html = await renderMarkdown("First.\n\n![Talk](https://youtu.be/dQw4w9WgXcQ)", "he");
    expect(html).toContain('title="Talk"');
    expect(html).toContain("<figcaption>Talk</figcaption>");
  });
  it("a YouTube link inside a sentence stays a link; a bad id stays text", async () => {
    const html = await renderMarkdown("See https://youtu.be/dQw4w9WgXcQ now.\n\nhttps://youtu.be/short");
    expect(html).not.toContain("<iframe");
  });
  it("only /media/ paths are local media; external images stay plain", async () => {
    const md = "First.\n\n![x](https://example.com/a.webp)\n\n![y](/other/a.png)";
    expect(await renderMarkdown(md)).toBe(await before(md));
  });
  it("media above the first paragraph moves after it", async () => {
    const html = await renderMarkdown("![A](/media/x/a.webp)\n\n![B](/media/x/b.mp4)\n\nThesis.\n\nLater.");
    const t = html.indexOf("Thesis."), a = html.indexOf("a.webp"), b = html.indexOf("b.mp4"), l = html.indexOf("Later.");
    expect(t).toBeGreaterThan(-1);
    expect(a).toBeGreaterThan(t);
    expect(b).toBeGreaterThan(a);
    expect(l).toBeGreaterThan(b);
  });
  it("a body with no media renders as before", async () => {
    const md = "# T\n\nOne with a [link](https://x.org) and a note.[^1]\n\n```js\nx\n```\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n![ext](https://example.com/i.png)\n\n[^1]: The note.\n";
    for (const lang of ["he", "en"] as const) expect(await renderMarkdown(md, lang)).toBe(await before(md, lang));
  });
  it("every existing content body renders as before", async () => {
    const root = join(__dirname, "../../content/items");
    let n = 0;
    for (const mode of readdirSync(root)) for (const f of readdirSync(join(root, mode)).filter((x) => x.endsWith(".md"))) {
      const raw = readFileSync(join(root, mode, f), "utf8").replace(/^---[\s\S]*?\n---\n/, "");
      if (/\]\(\/media\/|youtu/.test(raw)) continue;
      expect(await renderMarkdown(raw, "he")).toBe(await before(raw, "he"));
      n++;
    }
    expect(n).toBeGreaterThan(10);
  }, 30_000); // corpus-wide: every content body, so it gets the 30s timeout of the other corpus tests
  it("footnotes still split off with media present, and the figure stays in the body", async () => {
    const rendered = await renderMarkdown("Thesis.[^1]\n\n![Cap](/media/x/a.webp)\n\n## Part\n\nText.\n\n[^1]: Note.\n", "he");
    const shaped = shapeBody(rendered, "T");
    expect(shaped.notes).toContain("Note.");
    expect(shaped.html).toContain("<figure");
    expect(shaped.html).not.toContain("data-footnotes");
    expect(shaped.chapters).toHaveLength(1);
  });
  it("youtubeId accepts the three forms only", () => {
    expect(youtubeId("https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=3")).toBe("dQw4w9WgXcQ");
    expect(youtubeId("https://evil.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(youtubeId("javascript:alert(1)")).toBeNull();
  });
});
