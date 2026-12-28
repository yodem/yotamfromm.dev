// r6 G26: /llms.txt, /llms-full.txt and the Markdown twins. Published only: a fixture with a draft of every type in
// every mode, run with the local draft preview ON (PREVIEW_DRAFTS=1, VERCEL unset), must never show a draft.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
vi.setConfig({ testTimeout: 60_000 });
import { MODES } from "@/lib/schema";
import { publicRoutes } from "@/lib/routes";
import { llmsFullTxt, llmsTxt, resolvePage } from "@/lib/agents/markdown";
import { markdownAlternate, markdownPath, pagePathOfMarkdown } from "@/lib/agents/twin";
import { GET as llmsGET } from "../../src/app/llms.txt/route";
import { GET as llmsFullGET } from "../../src/app/llms-full.txt/route";
import { GET as mdGET } from "../../src/app/api/md/[...path]/route";

let tmp: string;
const prev = process.env.CONTENT_DIR;
const DRAFT = /draft-|טיוטה-סודית/;

function write(mode: string, slug: string, fm: Record<string, unknown>, body = "גוף הטקסט עם [קישור](https://example.org) ו-Claude Code.") {
  const f = path.join(tmp, "items", mode, `${slug}.md`);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const yaml = Object.entries(fm).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join("\n");
  fs.writeFileSync(f, `---\n${yaml}\n---\n${body}`);
}

beforeAll(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "llms-"));
  process.env.CONTENT_DIR = tmp;
  fs.mkdirSync(path.join(tmp, "pages"), { recursive: true });
  fs.writeFileSync(path.join(tmp, "pages", "about.he.md"), `---\ntitle: "אודות"\nsummary: "מי אני"\n---\nעל יותם.`);
  fs.writeFileSync(path.join(tmp, "pages", "privacy.he.md"), `---\ntitle: "פרטיות"\n---\nמדיניות.`);
  for (const mode of MODES) {
    for (const type of ["post", "article", "project"]) {
      const base = { mode, type, lang: "he", category: "shared-cat", tags: ["shared-tag"], publishedAt: "2026-10-01" };
      write(mode, `pub-${mode}-${type}`, { ...base, title: `כותרת ${mode} ${type}`, summary: "תקציר קצר", status: "published", series: { slug: "shared-series", order: 1 } });
      write(
        mode,
        `draft-${mode}-${type}`,
        { ...base, title: "טיוטה-סודית", status: "draft", publishedAt: "2026-10-09", category: "draft-cat", tags: ["draft-tag"], series: { slug: "draft-series", order: 1 } },
        "טיוטה-סודית: הטקסט הזה לא פורסם.",
      );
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
  vi.stubEnv("E2E_STUB", ""); // tracking off: no database in these tests
  vi.stubEnv("DATABASE_URL", "");
  vi.stubEnv("SITE_URL", "https://site.test");
});

const req = (p: string) => new Request(`https://site.test${p}`, { headers: { "user-agent": "ClaudeBot/1.0" } });
const params = (segments: string[]) => ({ params: Promise.resolve({ path: segments }) });

describe("twin URLs", () => {
  it("page ↔ .md, and /index.md for the home", () => {
    expect(markdownPath("/")).toBe("/index.md");
    expect(markdownPath("/philosopher/posts/x/")).toBe("/philosopher/posts/x.md");
    expect(markdownPath("/about/?q=1#top")).toBe("/about.md");
    expect(pagePathOfMarkdown("/philosopher/posts/x.md")).toBe("/philosopher/posts/x/");
    expect(pagePathOfMarkdown("/philosopher/posts/x/index.md")).toBe("/philosopher/posts/x/");
    expect(pagePathOfMarkdown(["philosopher", "posts", "x"])).toBe("/philosopher/posts/x/");
    expect(pagePathOfMarkdown(["index"])).toBe("/");
    expect(pagePathOfMarkdown("/index.md")).toBe("/");
    expect(pagePathOfMarkdown(["..", "etc", "passwd"])).toBeNull();
    expect(pagePathOfMarkdown("a\\b")).toBeNull();
    expect(markdownAlternate("/about/")).toEqual({ "text/markdown": "/about.md" });
  });
});

describe("llms.txt", () => {
  it("follows llmstxt.org: a title, a summary, a section per mode with .md links", async () => {
    const res = await llmsGET(req("/llms.txt"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/^text\/plain; charset=utf-8/);
    const txt = await res.text();
    expect(txt.split("\n")[0]).toBe("# יותם פרום");
    expect(txt).toMatch(/\n> \S/);
    // the developer section is English (r12) and says so: `lang: en` on its entries
    for (const h of ["## Developer", "## יחד", "## פילוסוף"]) expect(txt).toContain(h);
    // an entry's `lang` is the item's own: the fixture's developer items are Hebrew, so no marker (the English one is in r12-twin-language-body.test.tsx)
    expect(txt).not.toMatch(/pub-developer-project\.txt\) · lang/);
    expect(txt).toMatch(/developer\/cv\.txt\) · lang: en/);
    expect(txt).not.toMatch(/pub-philosopher-post\.txt\) · lang/);
    expect(txt).toContain("- [כותרת philosopher post](https://site.test/philosopher/posts/pub-philosopher-post.md): תקציר קצר");
    expect(txt).toContain("(https://site.test/developer/projects/pub-developer-project.md)");
    expect(txt).toContain("https://site.test/llms-full.txt");
  });

  it("lists every published item and no draft (preview on)", () => {
    const txt = llmsTxt();
    expect(txt).not.toMatch(DRAFT);
    expect(txt).not.toContain("draft-cat");
    expect(txt).not.toContain("draft-series");
    for (const mode of MODES) for (const type of ["post", "article", "project"]) expect(txt).toContain(`pub-${mode}-${type}`);
  });

  it("never uses the retired word for a post (G31)", () => {
    expect(llmsTxt()).not.toMatch(/רשומ/);
    expect(llmsFullTxt()).not.toMatch(/רשומ/);
  });
});

describe("llms-full.txt", () => {
  it("is every published item as Markdown with the frontmatter essentials, and no draft", async () => {
    const res = await llmsFullGET(req("/llms-full.txt"));
    expect(res.headers.get("content-type")).toMatch(/^text\/plain/);
    const txt = await res.text();
    expect(txt).not.toMatch(DRAFT);
    for (const k of ["title:", "mode: philosopher", "type: article", "date: 2026-10-01", "url: https://site.test/", "category:", "series:"]) expect(txt).toContain(k);
    expect(txt).toContain("גוף הטקסט");
    expect(txt).toContain("על יותם.");
  });
});

describe("Markdown twins", () => {
  it("every public route has a twin, served as text/markdown", async () => {
    const routes = publicRoutes();
    expect(routes.length).toBeGreaterThan(10);
    for (const r of routes) {
      const doc = resolvePage(r);
      expect(doc, r).not.toBeNull();
      expect(doc!.markdown).not.toMatch(DRAFT);
    }
    const res = await mdGET(req("/philosopher/posts/pub-philosopher-post.md"), params(["philosopher", "posts", "pub-philosopher-post"]));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
    expect(res.headers.get("link")).toBe('<https://site.test/philosopher/posts/pub-philosopher-post/>; rel="canonical"');
    const md = await res.text();
    expect(md.startsWith("---\ntitle:")).toBe(true);
    expect(md).toContain("# כותרת philosopher post");
    expect(md).toContain("גוף הטקסט");
  });

  it("index pages give lists of links; the home gives the mode sections", async () => {
    const home = await (await mdGET(req("/index.md"), params(["index"]))).text();
    expect(home).toContain("## פילוסוף");
    expect(home).toContain("https://site.test/philosopher/articles.md");
    const blog = resolvePage("/philosopher/blog/")!.markdown;
    expect(blog).toContain("(https://site.test/philosopher/posts/pub-philosopher-post.md)");
    expect(blog).not.toContain("pub-philosopher-article");
    const series = resolvePage("/philosopher/series/")!.markdown;
    expect(series).toContain("https://site.test/philosopher/series/shared-series.md");
    expect(series).not.toContain("אין עדיין פריטים");
    expect(resolvePage("/search/")).toBeNull();
    const tag = resolvePage(`/tags/${encodeURIComponent("shared-tag")}/`);
    expect(tag?.markdown).toContain("pub-together-post");
  });

  it("a draft's twin, a draft label and an unknown path are 404s", async () => {
    for (const segs of [
      ["philosopher", "posts", "draft-philosopher-post"],
      ["together", "posts", "draft-together-post"],
      ["developer", "projects", "draft-developer-project"],
      ["philosopher", "category", "draft-cat"],
      ["together", "series", "draft-series"],
      ["tags", "draft-tag"],
      ["admin"],
      ["api", "views"],
      ["..", "..", "etc", "passwd"],
    ]) {
      const res = await mdGET(req(`/${segs.join("/")}.md`), params(segs));
      expect(res.status, segs.join("/")).toBe(404);
      expect(await res.text()).not.toMatch(DRAFT);
    }
  });
});

describe("the twin rewrites (MARKDOWN_REWRITES, for next.config beforeFiles)", () => {
  it("map every twin URL shape to the twin route, with Next's own matcher", async () => {
    const { MARKDOWN_REWRITES } = await import("@/lib/agents/rewrites");
    const { getPathMatch } = await import("next/dist/shared/lib/router/utils/path-match");
    const route = (p: string): string | null => {
      for (const r of MARKDOWN_REWRITES) {
        const params = getPathMatch(r.source, { removeUnnamedParams: true, strict: true })(p);
        if (params) {
          const seg = params.path;
          return r.destination.replace(":path+", Array.isArray(seg) ? seg.join("/") : String(seg ?? ""));
        }
      }
      return null;
    };
    expect(route("/index.md")).toBe("/api/md/index");
    expect(route("/philosopher/posts/x.md")).toBe("/api/md/philosopher/posts/x");
    expect(route("/philosopher/posts/x/index.md")).toBe("/api/md/philosopher/posts/x");
    expect(route("/about.md")).toBe("/api/md/about");
    expect(route("/philosopher/posts/x/")).toBeNull();
    expect(route("/llms.txt")).toBeNull();
  });
});
