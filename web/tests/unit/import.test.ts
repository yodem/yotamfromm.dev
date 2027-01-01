// Phase 2 importer: pure helpers (slugging, stripping, flagging, series parsing, RSC extraction) and the
// end-to-end build (idempotent: same manifest + snapshots -> byte-identical files).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import matter from "gray-matter";
import {
  build,
  cleanExport,
  cleanLinks,
  cvFlags,
  detectPersonNames,
  extractRscArticle,
  parseSeries,
  keptFields,
  renderItem,
  slugify,
  stripPrivate,
} from "../../scripts/import/import";
import { ContentItem } from "@/lib/schema";

describe("slugify", () => {
  it("lowercases ASCII and joins words with single hyphens", () => {
    expect(slugify("Bilaam_and_Moses")).toBe("bilaam-and-moses");
    expect(slugify("  IDF--Soldier  Soul ")).toBe("idf-soldier-soul");
  });
  it("drops non-ASCII and falls back to the given prefix when nothing is left", () => {
    expect(slugify("בין בלעם למשה", "item")).toMatch(/^item-[0-9a-f]{8}$/);
    expect(slugify("בין בלעם למשה", "item")).toBe(slugify("בין בלעם למשה", "item"));
  });
  it("pads numbered series slugs", () => {
    expect(slugify("yahadutechnologia 7")).toBe("yahadutechnologia-7");
  });
});

describe("stripPrivate", () => {
  it("removes grade lines and reports them", () => {
    const r = stripPrivate("פסקה ראשונה\nציון: 95\nפסקה שנייה");
    expect(r.text).toBe("פסקה ראשונה\nפסקה שנייה");
    expect(r.removed).toContain("grade");
  });
  it("removes lecturer-comment blocks up to the next blank line", () => {
    const r = stripPrivate("טקסט שלי\n\nהערת המרצה: יפה מאוד\nאבל חסר מקור\n\nהמשך שלי");
    expect(r.text).toBe("טקסט שלי\n\nהמשך שלי");
    expect(r.removed).toContain("lecturer-comment");
  });
  it("removes Israeli ID numbers outright", () => {
    const r = stripPrivate("יותם פרום ת.ז. 123456789\nגוף");
    expect(r.text).not.toMatch(/123456789/);
    expect(r.removed).toContain("id-number");
  });
  it("leaves ordinary text and page numbers alone", () => {
    const src = "(פירוש בראשית רבה, עמ׳ 170-172)\nבשנת 1923";
    expect(stripPrivate(src)).toEqual({ text: src, removed: [] });
  });
});

describe("cleanExport", () => {
  it("drops heading anchors, TOC links and images, and normalises pandoc footnotes", () => {
    const src = [
      "[**מבוא\t3**](#מבוא)",
      "> [ד.א: המסגרת 8](#_heading=)",
      "## **מבוא** {#מבוא}",
      "",
      "",
      "",
      "טקסט^([\\[1\\]](#ftnt1)) המשך![][image1]",
      "[image1]: <data:image/png;base64,AAAA>",
      "[\\[1\\]](#ftnt_ref1) הערה שלי.",
    ].join("\n");
    expect(cleanExport(src)).toBe("## **מבוא**\n\nטקסט[^1] המשך\n[^1]: הערה שלי.");
  });
  it("leaves ordinary links and text alone", () => {
    const src = "ראו [ספריא](https://www.sefaria.org.il) ועוד.";
    expect(cleanExport(src)).toBe(src);
  });
});

describe("cleanLinks", () => {
  it("reduces facebook tracking redirects to the target URL without fbclid", () => {
    const fb =
      "[https://x.app/](https://l.facebook.com/l.php?u=https%3A%2F%2Fjewish-philosophy.vercel.app%2F%3Ffbclid%3DIwZX&h=AT1&__tn__=-UK-R)";
    expect(cleanLinks(fb)).toBe("[https://x.app/](https://jewish-philosophy.vercel.app/)");
  });
});

describe("detectPersonNames", () => {
  it("finds titled names (Prof., Dr.) in Hebrew and English", () => {
    const names = detectPersonNames("לפי ד”ר ישראל ישראלי, ועוד פרופ' שלום צדיק. RA, Dr. Jane Sample Doe");
    expect(names).toEqual(expect.arrayContaining(["ד”ר ישראל ישראלי", "פרופ' שלום צדיק", "Dr. Jane Sample"]));
  });
});

describe("cvFlags", () => {
  it("flags numbers, titles and the disputed CV deterministically", () => {
    expect(cvFlags({ text: "חסך 26+ שנות עבודה", cv: "fullstack" })).toEqual(["number-needs-check"]);
    expect(cvFlags({ text: "מהנדס AI-Enablement", cv: "ai-enablement", title: true })).toEqual([
      "source-disputed",
      "title-needs-check",
    ]);
  });
  it("finds the title in prose, not only where it was marked by hand", () => {
    expect(
      cvFlags({ text: "מהנדס AI-Enablement עם יותר מ-5 שנות ניסיון", cv: "ai-enablement", original: "AI-enablement engineer with 5+ years" }),
    ).toEqual(["number-needs-check", "source-disputed", "title-needs-check"]);
    expect(cvFlags({ text: "Lorem", cv: "fullstack", original: "Led development of a new ER system" })).toEqual([]);
  });
});

const SERIES_DOC = [
  "# יהדוטכנולוגיה",
  "",
  "## פוסטים",
  "",
  "### פוסט 1 29.9.24",
  "",
  "שלום לינקדין\\!",
  "",
  "### ",
  "",
  "### פוסט 3 16.10.24 סוכות - צילא דקופיילוט",
  "",
  'יהדוטכנולוגיה \\#4 - "צילא דקופיילוט"',
  "",
  "גוף ארבע",
  "",
  "### יהדוטכנולוגיה \\#10 – תורה כתשתית פיתוח",
  "",
  "גוף עשר",
  "",
  "## רעיונות",
  "",
  "  - רעיון שלא פורסם",
].join("\n");

describe("parseSeries", () => {
  const posts = parseSeries(SERIES_DOC);
  it("orders by the in-text #N, not the doc's 'פוסט N' label", () => {
    expect(posts.map((p) => p.order)).toEqual([1, 4, 10]);
  });
  it("takes dates only where the heading has one", () => {
    expect(posts.map((p) => p.date)).toEqual(["2024-09-29", "2024-10-16", undefined]);
  });
  it("derives titles from the text and never invents one", () => {
    expect(posts.map((p) => p.title)).toEqual([
      "יהדוטכנולוגיה #1",
      "יהדוטכנולוגיה #4 – צילא דקופיילוט",
      "יהדוטכנולוגיה #10 – תורה כתשתית פיתוח",
    ]);
  });
  it("stops before the ideas section and keeps bodies verbatim", () => {
    expect(posts.at(-1)!.body).toBe("גוף עשר");
    expect(posts[1].body).toBe('יהדוטכנולוגיה \\#4 - "צילא דקופיילוט"\n\nגוף ארבע');
    expect(posts.some((p) => p.body.includes("רעיון שלא פורסם"))).toBe(false);
  });
});

describe("extractRscArticle", () => {
  const body = "# כותרת\n\nגוף המאמר";
  const n = Buffer.byteLength(body, "utf8").toString(16);
  const payload = `1:["$","meta",null,{"property":"og:title","content":"כותרת | בלוג | אתר"}]\n2:["$","meta",null,{"property":"article:published_time","content":"2026-06-26T06:55:18.680Z"}]\n3:["$","meta",null,{"property":"article:author","content":"יותם פרום"}]\n5f:T${n},${body}6:["$","div"]`;
  const html = `<html><script>self.__next_f.push([1,${JSON.stringify(payload)}])</script></html>`;
  it("returns the markdown body, title, author and date", () => {
    expect(extractRscArticle(html)).toEqual({
      title: "כותרת",
      author: "יותם פרום",
      published: "2026-06-26",
      body,
    });
  });
  it("keeps escaped quotes inside meta values", () => {
    const p = `1:["$","meta",null,{"property":"og:title","content":"בין \\"עורמה\\" לממצא | בלוג"}]\n5f:T${n},${body}`;
    const a = extractRscArticle(`<script>self.__next_f.push([1,${JSON.stringify(p)}])</script>`);
    expect(a.title).toBe('בין "עורמה" לממצא');
  });
  it("refuses a body that is JSON-LD rather than markdown", () => {
    const ld = '{"@context":"https://schema.org"}';
    const p2 = `9:T${Buffer.byteLength(ld).toString(16)},${ld}`;
    expect(() => extractRscArticle(`<script>self.__next_f.push([1,${JSON.stringify(p2)}])</script>`)).toThrow(/JSON-LD/);
  });
});

describe("renderItem", () => {
  it("writes frontmatter that the ContentItem schema accepts as a draft", () => {
    const md = renderItem(
      {
        mode: "together",
        type: "post",
        title: "יהדוטכנולוגיה #4 – צילא דקופיילוט",
        category: "judaism-and-technology",
        tags: [],
        publishedAt: "2024-10-16",
        series: { slug: "yahadutechnologia", order: 4 },
        source: { kind: "drive", ref: "doc-id", note: "הערה" },
      },
      "גוף",
    );
    const { data, content } = matter(md);
    const item = ContentItem.parse(data);
    expect(item.status).toBe("draft");
    expect(item.lang).toBe("he");
    expect(item.publishedAt).toBe("2024-10-16");
    expect(content.trim()).toBe("גוף");
  });
});

describe("build (fixture)", () => {
  function fixture(): string {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "import-"));
    const src = path.join(root, "scripts");
    fs.mkdirSync(path.join(src, "sources", "drive"), { recursive: true });
    fs.writeFileSync(path.join(src, "sources", "drive", "series.md"), SERIES_DOC);
    fs.writeFileSync(path.join(src, "sources", "drive", "paper.md"), "# כותרת\n\nפסקה\nציון: 90\n");
    fs.writeFileSync(
      path.join(src, "sources", "cv-facts.source.json"),
      JSON.stringify({
        sources: { fullstack: "cv-file-1" },
        facts: [{ id: "fs-b", cv: "fullstack", section: "Experience", original: "Saved 26+ years", text: "חסך 26+ שנים" }],
        contradictions: [],
      }),
    );
    fs.writeFileSync(
      path.join(src, "manifest.json"),
      JSON.stringify({
        series: [
          {
            slug: "yahadutechnologia",
            snapshot: "sources/drive/series.md",
            ref: "series-id",
            mode: "together",
            category: "judaism-and-technology",
            note: "transcribed",
            posts: { "10": { flags: ["manual-flag"] } },
          },
        ],
        items: [
          {
            slug: "a-paper",
            mode: "philosopher",
            type: "article",
            category: "modern-jewish-thought",
            title: "כותרת",
            snapshot: "sources/drive/paper.md",
            dropLeadingLines: 1,
            source: { kind: "drive", ref: "paper-id" },
            publishedAt: "2026-01-01",
            flags: ["date-from-drive-modified"],
          },
        ],
        excluded: [{ ref: "x", title: "לא שלו", reason: "not Yotam's" }],
      }),
    );
    return root;
  }

  it("a new item file gets createdAt from its publication date; a re-import keeps what the file has", () => {
    const root = fixture();
    const out = path.join(root, "content");
    const run = () => build({ scriptsDir: path.join(root, "scripts"), contentDir: out });
    const file = path.join(out, "items/together/yahadutechnologia-01.md");
    const data = () => matter(fs.readFileSync(file, "utf8"), {}).data;
    run();
    expect(data().createdAt).toBe(data().publishedAt);
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/^createdAt: .*\n/m, ""));
    run();
    expect(data().createdAt).toBeUndefined();
    // a publication date still to come: the piece was not made later than today
    fs.rmSync(file);
    const doc = path.join(root, "scripts/manifest.json");
    const manifest = JSON.parse(fs.readFileSync(doc, "utf8"));
    const item = manifest.items[0];
    item.publishedAt = "2999-01-01";
    delete item.meta;
    item.title = "T";
    fs.writeFileSync(doc, JSON.stringify(manifest));
    const later = path.join(out, `items/${item.mode}/${item.slug}.md`);
    fs.rmSync(later);
    run();
    expect(matter(fs.readFileSync(later, "utf8"), {}).data.createdAt).toBe(new Date().toISOString().slice(0, 10));
  });

  it("writes drafts, cv facts and a report, and a second run is byte-identical", () => {
    const root = fixture();
    const out = path.join(root, "content");
    build({ scriptsDir: path.join(root, "scripts"), contentDir: out });
    const snap = () =>
      fs
        .readdirSync(out, { recursive: true, withFileTypes: true })
        .filter((d) => d.isFile())
        .map((d) => {
          const p = path.join(d.parentPath, d.name);
          return [path.relative(out, p), fs.readFileSync(p, "utf8")] as const;
        })
        .sort();
    const first = snap();
    build({ scriptsDir: path.join(root, "scripts"), contentDir: out });
    expect(snap()).toEqual(first);

    const files = first.map(([f]) => f);
    expect(files).toEqual(
      expect.arrayContaining([
        "items/together/yahadutechnologia-01.md",
        "items/together/yahadutechnologia-04.md",
        "items/together/yahadutechnologia-10.md",
        "items/philosopher/a-paper.md",
        "cv-facts.json",
        "import-report.md",
      ]),
    );
    const paper = matter(fs.readFileSync(path.join(out, "items/philosopher/a-paper.md"), "utf8"));
    expect(paper.content).not.toMatch(/ציון/);
    expect(paper.content).not.toMatch(/^# כותרת/m);
    const undated = matter(fs.readFileSync(path.join(out, "items/together/yahadutechnologia-10.md"), "utf8"));
    expect(undated.data.publishedAt).toBe("2000-01-01");

    const cv = JSON.parse(fs.readFileSync(path.join(out, "cv-facts.json"), "utf8"));
    expect(cv.facts[0]).toMatchObject({
      id: "fs-b",
      status: "draft",
      source: { fileId: "cv-file-1", section: "Experience" },
      flags: ["number-needs-check"],
    });

    const report = fs.readFileSync(path.join(out, "import-report.md"), "utf8");
    expect(report).toMatch(/series-id/);
    expect(report).toMatch(/paper-id/);
    expect(report).toMatch(/date-placeholder/);
    expect(report).toMatch(/manual-flag/);
    expect(report).toMatch(/grade/);
    expect(report).toMatch(/לא שלו/);
  });
});

describe("renderItem keeps an existing cover (integration: a re-run must not drop the image field)", () => {
  it("appends the item's image line unchanged and the result still parses", () => {
    const img = { src: "/media/x/cover.webp", alt: "ספר אדום על שולחן", prompt: "a red book", provider: "codex" };
    const line = `image: ${JSON.stringify(img)}`;
    const md = renderItem(
      { mode: "philosopher", type: "post", title: "כותרת", category: "philosophy", tags: ["א"], publishedAt: "2026-01-01", source: { kind: "drive", ref: "abc" } },
      "גוף",
      line,
    );
    expect(md).toContain(`\n${line}\n---`);
    const parsed = ContentItem.parse(matter(md).data);
    expect(parsed.image).toEqual(img);
  });
});

describe("renderItem keeps an existing status and date (G12: a re-import must not undo the publishing)", () => {
  const fm: Parameters<typeof renderItem>[0] = { mode: "philosopher", type: "post", title: "כותרת", category: "philosophy", tags: ["א"], publishedAt: "2000-01-01", source: { kind: "drive", ref: "abc" } };
  it("a kept status and publishedAt win over the importer's draft and placeholder date", () => {
    const data = matter(renderItem({ ...fm }, "גוף", undefined, { status: "published", publishedAt: "2026-09-18" })).data;
    expect(data.status).toBe("published");
    expect(data.publishedAt).toBe("2026-09-18");
  });
  it("a new item is still a draft with the importer's date", () => {
    const data = matter(renderItem({ ...fm }, "גוף")).data;
    expect(data.status).toBe("draft");
    expect(data.publishedAt).toBe("2000-01-01");
  });
});

describe("keptFields (re-import keeps what the CMS saved)", () => {
  it("reads quoted and unquoted status and dates, as the CMS writes them", () => {
    expect(keptFields("---\nstatus: published\npublishedAt: 2026-09-01\ntitle: x")).toEqual({ status: "published", publishedAt: "2026-09-01" });
    expect(keptFields('---\nstatus: "draft"\npublishedAt: "2026-09-02"')).toEqual({ status: "draft", publishedAt: "2026-09-02" });
  });
  it("a CMS-saved published item stays published through renderItem", () => {
    const keep = keptFields("---\nstatus: published\npublishedAt: 2026-09-01");
    const md = renderItem({ mode: "philosopher", type: "post", title: "t", summary: "", category: "c", tags: [], lang: "he", source: { kind: "drive", ref: "r" } } as never, "גוף", undefined, keep);
    expect(md).toMatch(/^status: "?published"?$/m);
  });
  it("garbage frontmatter keeps nothing", () => {
    expect(keptFields("---\n: : [")).toEqual({});
  });
});
