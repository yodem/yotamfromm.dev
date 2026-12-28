// r8 G3 (R-TE-11): the .md and .txt twins of every public page, the Word download only under the configured
// prefixes, /llms.txt naming both twins, and no draft anywhere.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
vi.setConfig({ testTimeout: 60_000 });
import { MODES } from "@/lib/schema";
import { publicRoutes } from "@/lib/routes";
import { llmsTxt, resolvePage } from "@/lib/agents/markdown";
import { DOCX_PREFIXES, docxAllowed, pageTwins } from "@/lib/agents/page-twins";
import { markdownToText, textTwin } from "@/lib/agents/text";
import { pagePathOfMarkdown, textPath } from "@/lib/agents/twin";
import { GET as mdGET } from "../../src/app/api/md/[...path]/route";
import { GET as exportGET } from "../../src/app/api/export/[format]/route";

let tmp: string;
const prev = process.env.CONTENT_DIR;
const DRAFT = /draft-|טיוטה-סודית/;

function write(mode: string, slug: string, fm: Record<string, unknown>, body = "גוף הטקסט עם [קישור](https://example.org) ו-**מודגש** ו-Claude Code.\n\nפסקה שנייה.") {
  const f = path.join(tmp, "items", mode, `${slug}.md`);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const yaml = Object.entries(fm).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join("\n");
  fs.writeFileSync(f, `---\n${yaml}\n---\n${body}`);
}

beforeAll(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "twins-"));
  process.env.CONTENT_DIR = tmp;
  fs.mkdirSync(path.join(tmp, "pages"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "pages", "about.he.md"), `---\ntitle: "אודות"\nsummary: "מי אני"\n---\nעל יותם.`);
  fs.writeFileSync(path.join(tmp, "pages", "privacy.he.md"), `---\ntitle: "פרטיות"\n---\nמדיניות.`);
  for (const mode of MODES) {
    for (const type of ["post", "article", "project"]) {
      const base = { mode, type, lang: "he", category: "shared-cat", tags: ["shared-tag"], publishedAt: "2026-10-01", updatedAt: "2026-10-05" };
      write(mode, `pub-${mode}-${type}`, { ...base, title: `כותרת ${mode} ${type}`, summary: "תקציר קצר", status: "published" });
      write(mode, `draft-${mode}-${type}`, { ...base, title: "טיוטה-סודית", status: "draft", category: "draft-cat", tags: ["draft-tag"] }, "טיוטה-סודית: לא פורסם.");
    }
  }
});
afterAll(() => {
  process.env.CONTENT_DIR = prev;
  fs.rmSync(tmp, { recursive: true, force: true });
});
beforeEach(() => {
  vi.stubEnv("PREVIEW_DRAFTS", "1");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("E2E_STUB", "");
  vi.stubEnv("DATABASE_URL", "");
  vi.stubEnv("SITE_URL", "https://site.test");
});

const req = (p: string) => new Request(`https://site.test${p}`, { headers: { "user-agent": "ClaudeBot/1.0" } });
const twinGet = (pagePath: string, as: "md" | "txt") => {
  const segs = pagePathOfMarkdown(pagePath)!.split("/").filter(Boolean);
  return mdGET(req(`/api/md/${segs.join("/") || "index"}${as === "txt" ? "?as=txt" : ""}`), { params: Promise.resolve({ path: segs.length ? segs : ["index"] }) });
};
const exportGet = (format: string, p: string) =>
  exportGET(req(`/api/export/${format}/?path=${encodeURIComponent(p)}`), { params: Promise.resolve({ format }) });

const SAMPLES = [
  "/",
  "/about/",
  "/contact/",
  "/developer/",
  "/developer/projects/pub-developer-project/",
  "/philosopher/articles/pub-philosopher-article/",
  "/together/posts/pub-together-post/",
];

describe("pageTwins / docx config", () => {
  it("names md and txt for any path; docx only under the configured prefixes", () => {
    expect(textPath("/")).toBe("/index.txt");
    expect(textPath("/philosopher/posts/x/")).toBe("/philosopher/posts/x.txt");
    expect(pageTwins("/about/")).toEqual({ md: "/about.md", txt: "/about.txt" });
    expect(pageTwins("/philosopher/articles/x/")).toEqual({
      md: "/philosopher/articles/x.md",
      txt: "/philosopher/articles/x.txt",
      docx: "/api/export/docx/?path=%2Fphilosopher%2Farticles%2Fx%2F",
    });
    expect(docxAllowed("/philosopher/articles/x")).toBe(true);
    expect(docxAllowed("/together/posts/x/")).toBe(false);
    expect(docxAllowed("/developer/")).toBe(false);
    expect(DOCX_PREFIXES).toEqual(["/philosopher/"]);
  });

  it("the txt path parses back to the page", () => {
    expect(pagePathOfMarkdown("/about.txt")).toBe("/about/");
    expect(pagePathOfMarkdown(["philosopher", "posts", "x.txt"])).toBe("/philosopher/posts/x/");
  });
});

describe("the six sample pages (and the home): .md and .txt return 200 with text content types", () => {
  for (const p of SAMPLES) {
    it(p, async () => {
      expect(publicRoutes()).toContain(p);
      const md = await twinGet(p, "md");
      expect(md.status).toBe(200);
      expect(md.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
      const txt = await twinGet(p, "txt");
      expect(txt.status).toBe(200);
      expect(txt.headers.get("content-type")).toBe("text/plain; charset=utf-8");
      const body = await txt.text();
      const doc = resolvePage(p)!;
      // header: title, URL, llms.txt link
      expect(body.startsWith(`${doc.title}\n`)).toBe(true);
      expect(body).toContain(`https://site.test${p}`);
      expect(body).toContain("https://site.test/llms.txt");
      expect(body).not.toMatch(DRAFT);
      // no Markdown syntax left in the body
      expect(body).not.toMatch(/^#{1,6} /m);
      expect(body).not.toMatch(/\*\*|\]\(/);
    });
  }

  it("item twins carry the updated date; the txt keeps >= 95% of the Markdown's words", async () => {
    const p = "/philosopher/articles/pub-philosopher-article/";
    const txt = await (await twinGet(p, "txt")).text();
    expect(txt).toContain("2026-10-05");
    const doc = resolvePage(p)!;
    const words = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w) && !/^(https?:|[-#>*]+$)/.test(w));
    const md = words(doc.markdown.replace(/^---\n[\s\S]*?\n---\n/, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1"));
    const have = new Set(words(txt));
    const kept = md.filter((w) => have.has(w.replace(/[*_]/g, ""))).length;
    expect(kept / md.length).toBeGreaterThanOrEqual(0.95);
  });

  it("an unknown page and a draft are 404 for both twins", async () => {
    for (const as of ["md", "txt"] as const) {
      expect((await twinGet("/nope/", as)).status).toBe(404);
      for (const d of ["/philosopher/articles/draft-philosopher-article/", "/together/posts/draft-together-post/"]) {
        expect((await twinGet(d, as)).status).toBe(404);
      }
    }
  });
});

describe("markdownToText", () => {
  it("keeps link targets and drops the syntax", () => {
    const t = markdownToText("---\nt: x\n---\n# כותרת\n\n> ציטוט\n\nטקסט [קישור](https://a.org/x) ו-**מודגש** ו-![תמונה](https://a.org/i.png).\n\n- [פריט](https://a.org/y): תיאור");
    expect(t).toBe("כותרת\n\nציטוט\n\nטקסט קישור (https://a.org/x) ו-מודגש ו-תמונה (https://a.org/i.png).\n\n- פריט (https://a.org/y): תיאור");
  });
  it("textTwin header: title, URL, updated, md twin, llms.txt", () => {
    const t = textTwin({ path: "/about/", title: "אודות", description: "", markdown: "# אודות\n\nגוף\n", updated: "2026-10-01" });
    expect(t).toBe(
      "אודות\n=====\nכתובת העמוד: https://site.test/about/\nעודכן: 2026-10-01\nגרסת Markdown: https://site.test/about.md\nמפת האתר לסוכנים: https://site.test/llms.txt\n\nגוף\n",
    );
  });
});

describe("Word download only under the philosopher prefix", () => {
  it("philosopher item: docx 200; every other page: 404", async () => {
    const ok = await exportGet("docx", "/philosopher/articles/pub-philosopher-article/");
    expect(ok.status).toBe(200);
    for (const p of ["/about/", "/developer/projects/pub-developer-project/", "/together/posts/pub-together-post/", "/"]) {
      expect((await exportGet("docx", p)).status, p).toBe(404);
    }
    // the other formats are untouched
    expect((await exportGet("md", "/about/")).status).toBe(200);
  });
});

describe("/llms.txt lists every published page with both twins", () => {
  it("each route that has a twin names its .md and its .txt, and no draft appears", () => {
    const txt = llmsTxt();
    expect(txt).not.toMatch(DRAFT);
    for (const mode of MODES) {
      for (const type of ["post", "article", "project"]) {
        const slug = `pub-${mode}-${type}`;
        const line = txt.split("\n").find((l) => l.includes(`${slug}.md`));
        expect(line, slug).toBeTruthy();
        expect(line, slug).toContain(`${slug}.txt`);
      }
    }
    for (const p of ["/about/", "/privacy/", "/"]) {
      const stem = p === "/" ? "index" : p.slice(1, -1);
      const line = txt.split("\n").find((l) => l.includes(`site.test/${stem}.md`));
      expect(line, p).toContain(`site.test/${stem}.txt`);
    }
  });
});
