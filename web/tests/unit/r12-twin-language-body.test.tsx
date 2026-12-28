// r12 review fixes: the Markdown twin of a How I work component page carries the page's Markdown body (in full, before
// the practices); the content-language declarations (twin frontmatter, JSON-LD inLanguage, RSS items, exports) are the
// item's own `lang`, while the chrome keeps the mode's locale.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
vi.setConfig({ testTimeout: 60_000 });
import ItemJsonLd from "@/components/seo/ItemJsonLd";
import { exportPage } from "@/lib/agents/exporter";
import { llmsTxt, resolvePage } from "@/lib/agents/markdown";
import { textTwin } from "@/lib/agents/text";
import { getPublished } from "@/lib/items";
import { renderFeed } from "@/lib/rss";

const REAL = path.join(process.cwd(), "content");
// a distinctive sentence from content/how-i-work/working-modes.md, and one from the middle of it
const PASSAGE_START = "At 14:53 the review came back `review: invalid`.";
const PASSAGE_MID = "Codex had hit its usage limit and returned nothing.";

let tmp: string;
const prev = process.env.CONTENT_DIR;
function item(slug: string, lang: "en" | "he") {
  const f = path.join(tmp, "items", "developer", `${slug}.md`);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(
    f,
    `---\nmode: developer\ntype: project\ntitle: "${slug}"\nsummary: "s"\ncategory: ai-enablement\nlang: ${lang}\nstatus: published\npublishedAt: "2026-10-01"\n---\nbody ${lang}\n`,
  );
}
beforeAll(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "r12-twin-"));
  fs.cpSync(path.join(REAL, "how-i-work"), path.join(tmp, "how-i-work"), { recursive: true });
  item("en-item", "en");
  item("he-item", "he");
  process.env.CONTENT_DIR = tmp;
});
afterAll(() => {
  process.env.CONTENT_DIR = prev;
  fs.rmSync(tmp, { recursive: true, force: true });
});

describe("How I work component twin carries the page body", () => {
  const p = "/developer/how-i-work/working-modes/";
  it("the .md twin has the body in full, before the practices and the source", () => {
    const md = resolvePage(p)!.markdown;
    expect(md).toContain(PASSAGE_START);
    expect(md).toContain(PASSAGE_MID);
    const body = fs.readFileSync(path.join(REAL, "how-i-work", "working-modes.md"), "utf8").trim();
    expect(md).toContain(body);
    const firstPractice = JSON.parse(fs.readFileSync(path.join(REAL, "how-i-work", "components", "working-modes.json"), "utf8")).practices?.[0]?.title;
    if (firstPractice) expect(md.indexOf(PASSAGE_START)).toBeLessThan(md.indexOf(`## ${firstPractice}`));
  });
  it("the export (md, txt twin) has it too", () => {
    const ex = exportPage("md", p)!;
    expect(String(ex.body)).toContain(PASSAGE_START);
    expect(textTwin(resolvePage(p)!)).toContain(PASSAGE_MID);
  });
});

describe("an item declares its own language", () => {
  it("the twin frontmatter says en for an English item and he for a Hebrew one, the chrome stays English", () => {
    const en = resolvePage("/developer/projects/en-item/")!.markdown;
    const he = resolvePage("/developer/projects/he-item/")!.markdown;
    expect(en).toMatch(/^lang: en$/m);
    expect(he).toMatch(/^lang: he$/m);
    expect(he).toMatch(/^author: "Yotam Fromm"/m); // the mode's (English) chrome
  });
  it("llms.txt marks only the English item as lang: en", () => {
    const line = (s: string) => llmsTxt().split("\n").find((l) => l.includes(`/${s}.md`))!;
    expect(line("en-item")).toContain("lang: en");
    expect(line("he-item")).not.toContain("lang: en");
  });
  it("the article JSON-LD inLanguage is the item's", () => {
    for (const [slug, lang] of [["en-item", "en"], ["he-item", "he"]] as const) {
      const i = getPublished({ mode: "developer" }).find((x) => x.slug === slug)!;
      expect(renderToStaticMarkup(<ItemJsonLd item={i} />)).toContain(`"inLanguage":"${lang}"`);
    }
  });
  it("the RSS items carry the item's language; the developer channel stays en", () => {
    const xml = renderFeed("developer");
    const block = (slug: string) => xml.split("<item>").find((b) => b.includes(`/${slug}/`))!;
    expect(block("en-item")).toContain("<dc:language>en</dc:language>");
    expect(block("he-item")).toContain("<dc:language>he</dc:language>");
    expect(xml).toContain("<language>en</language>");
  });
});
