import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { GET, generateStaticParams } from "../../src/app/search-index/[part]/route";
import { Engine } from "../../src/lib/search/engine";
import { plainText, searchMeta, searchText } from "../../src/lib/search/index-data";

const get = (part: string) => GET(new Request(`http://x/search-index/${part}`), { params: Promise.resolve({ part }) });

const BODY = [
  "## Heading zebra",
  "",
  "A **bold** zebra, half**joined**, [a link](https://secret.example/path) and <https://auto.example/x> or https://bare.example/y.",
  "",
  "<!-- hidden-note zebra -->",
  "",
  "![alt words](/media/pic.webp)",
  "",
  "```ts",
  'const zebra = "<kept>";',
  "```",
  "",
  "| a | b |",
  "|---|---|",
  "| cell | other |",
  "",
  "A note.[^1] Some <sup>raised</sup> text with `inline code`.",
  "",
  "[^1]: The footnote.",
].join("\n");

describe("plain text", () => {
  it("keeps the words and code, drops markup, addresses, fences and comments", () => {
    expect(plainText(BODY)).toBe(
      'Heading zebra A bold zebra, halfjoined, a link and or . const zebra = "<kept>"; a b cell other A note. Some raised text with inline code. The footnote.',
    );
  });
});

describe("only published, visible pieces", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "search-index-"));
  const plant = (rel: string, slug: string, extra: string) => {
    fs.mkdirSync(path.join(dir, rel), { recursive: true });
    fs.writeFileSync(
      path.join(dir, rel, `${slug}.md`),
      `---\nmode: developer\ntype: post\ntitle: T ${slug}\nsummary: S ${slug}\ncategory: c\nlang: en\npublishedAt: "2026-01-01"\n${extra}\n---\n${BODY}\nmarker-${slug}\n`,
    );
  };
  plant("items/developer", "shown", "status: published");
  plant("items/developer", "drafted", "status: draft");
  plant("items/developer", "concealed", "status: published\nhidden: true");
  plant("trash/items/developer", "trashed", "status: published");
  plant("trash", "loose", "status: published");
  afterAll(() => {
    vi.unstubAllEnvs();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it("puts no draft, hidden item or trash in either file", async () => {
    vi.stubEnv("CONTENT_DIR", dir);
    const both = (await (await get("meta.json")).text()) + (await (await get("text.json")).text());
    expect(both).toContain("marker-shown");
    for (const no of ["drafted", "concealed", "trashed", "loose"]) expect(both).not.toContain(no);
    expect((await searchMeta()).pieces).toMatchObject([{ slug: "shown", url: "/developer/blog/shown/", created: "2026-01-01" }]);
  });

  it("returns passages with no markup", async () => {
    vi.stubEnv("CONTENT_DIR", dir);
    const e = new Engine((await searchMeta()).pieces);
    e.addText(searchText().text);
    const [hit] = e.search("zebra").hits;
    expect(hit.passage.ranges.length).toBeGreaterThan(0);
    expect(hit.passage.text).not.toMatch(/\*\*|##|\]\(|```|<!--|https?:|hidden-note|\/media\//);
  });
});

describe("the two files of the real site", () => {
  it("are the only parts", async () => {
    vi.unstubAllEnvs();
    vi.stubEnv("ALLOW_MISSING_TAG_REGISTRY", "1");
    expect(generateStaticParams()).toEqual([{ part: "meta.json" }, { part: "text.json" }]);
    for (const part of ["other.json", "meta", "constructor", "__proto__"]) expect((await get(part)).status).toBe(404);
  });

  it("parse, agree, and the text stays under 2.5 MB", async () => {
    const [meta, text] = [await (await get("meta.json")).text(), await (await get("text.json")).text()];
    const pieces = JSON.parse(meta).pieces as { mode: string; slug: string }[];
    expect(pieces.length).toBeGreaterThan(50);
    expect(Object.keys(JSON.parse(text).text)).toHaveLength(pieces.length);
    expect(Object.keys(JSON.parse(text).text).sort()).toEqual(pieces.map((p) => `${p.mode}/${p.slug}`).sort());
    expect(Buffer.byteLength(text)).toBeLessThan(2.5 * 1024 * 1024);
  });
});
