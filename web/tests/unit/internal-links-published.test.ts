// A published item never links to an item that is not published (Yotam, 2026-11-27: the software factory opener
// linked to the memory post while it was still a draft). The link would 404 for readers, so CI fails instead.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { describe, expect, it } from "vitest";
import { itemPathOf, linkDestinations, unpublishedLinks } from "../../scripts/content/internal-links";

const ITEMS = path.resolve(__dirname, "../../content/items");

type Meta = { file: string; path: string; status: string | undefined; body: string };

function load(): Meta[] {
  const out: Meta[] = [];
  for (const mode of fs.readdirSync(ITEMS)) {
    const dir = path.join(ITEMS, mode);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".md"))) {
      const { data, content } = matter(fs.readFileSync(path.join(dir, f), "utf8"));
      out.push({ file: `${mode}/${f}`, path: itemPathOf(data.mode || mode, data.type, f.replace(/\.md$/, "")), status: data.status, body: content });
    }
  }
  return out;
}

describe("internal-links helper", () => {
  const status = new Map<string, string | undefined>([
    ["/developer/blog/draft/", "draft"],
    ["/developer/blog/live/", "published"],
  ]);
  const from = "/developer/blog/here/";
  it("finds inline, slashless, relative, autolink, reference and absolute site links", () => {
    for (const body of [
      "[a](/developer/blog/draft/)",
      "[a](/developer/blog/draft#part)",
      "[a](../draft/)",
      "<https://yotamfromm.dev/developer/blog/draft>",
      "[a][r]\n\n[r]: https://www.yotamfromm.dev/developer/blog/draft/",
      "Bare https://yotamfromm.dev/developer/blog/draft/ in prose.",
      '[a](/developer/blog/draft/ "Title (part one)")',
    ])
      expect(unpublishedLinks(body, from, status), body).toEqual(["/developer/blog/draft/"]);
  });
  it("ignores other sites, code, prose paths and published targets", () => {
    for (const body of [
      "[a](https://other.example/developer/blog/draft/)",
      "Run `open /developer/blog/draft/` here.",
      "```text\n[a](/developer/blog/draft/)\n```",
      "The path /developer/blog/draft/ in prose is not a link.",
      "[a](/developer/blog/live/)",
      "    [a](/developer/blog/draft/)",
      "  ```\n  [a](/developer/blog/draft/)\n  ```",
      '<a href="/developer/blog/draft/">raw HTML is dropped</a>',
      "Text.\n\n[unused]: /developer/blog/draft/",
      "[a][r]\n\n[r]: /developer/blog/live/\n[r]: /developer/blog/draft/",
      "[a](/100%/)",
    ])
      expect(unpublishedLinks(body, from, status), body).toEqual([]);
  });
  it("a link to the item's own page (a heading anchor) does not block it", () => {
    expect(unpublishedLinks("[s](#overview)", "/developer/blog/draft/", status)).toEqual([]);
  });
  it("keeps titles out of the destination", () => {
    expect(linkDestinations('[a](/x/ "title")')).toEqual(["/x/"]);
  });
});

describe("internal links from published items", () => {
  const items = load();
  const status = new Map(items.map((i) => [i.path, i.status]));
  it("finds the content", () => {
    expect(items.length).toBeGreaterThan(10);
  });
  for (const i of items.filter((x) => x.status === "published")) {
    it(`${i.file} links only to published items`, () => {
      expect(unpublishedLinks(i.body, i.path, status), `${i.file} links to unpublished items`).toEqual([]);
    });
  }
});
