// The local draft preview (PREVIEW_DRAFTS=1). Pages may show drafts, marked; public outputs never may, flag or not.
//  - previewDrafts() is off whenever VERCEL is set, and needs exactly "1".
//  - With the flag on, the page helpers include drafts; getPublished(), RSS, the sitemap
//    and the weekly digest still contain no draft.
//  - Drafts render with "טיוטה — לא פורסם" (list tag and page banner); a published item renders neither.
//  - A draft's staged cover is shown only in preview; /preview-media/<slug>/ is a 404 outside it.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import DraftBanner from "@/components/ui/DraftBanner";
import DraftTag from "@/components/ui/DraftTag";
import * as content from "@/lib/content";
import { coverUrl } from "@/lib/images/staged";
import { getItems, getPublished } from "@/lib/items";
import { selectDigestItems } from "@/lib/newsletter/digest";
import { pageItems, previewDrafts } from "@/lib/preview";
import { publicRoutes } from "@/lib/routes";
import { FEEDS, renderFeed } from "@/lib/rss";
import { DRAFT_LABEL } from "@/lib/site";
import sitemap from "../../src/app/sitemap";

const WEB = path.resolve(__dirname, "../..");
let tmp = "";
const DRAFT_SLUG = "preview-draft-post";
const DRAFT_TITLE = "טיוטה-שאסור-שתצא";
const PUB_SLUG = "preview-published-post";
// A date inside last week's digest window for "now" below, so a leaking draft would be selected.
const NOW = new Date("2026-10-21T12:00:00Z");

function write(mode: string, slug: string, fm: Record<string, unknown>, body = "גוף") {
  const f = path.join(tmp, "items", mode, `${slug}.md`);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const yaml = Object.entries(fm).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join("\n");
  fs.writeFileSync(f, `---\n${yaml}\n---\n${body}\n`);
}

beforeAll(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "preview-"));
  const base = { mode: "philosopher", type: "post", category: "preview-cat", lang: "he", publishedAt: "2026-10-14" };
  write("philosopher", PUB_SLUG, { ...base, title: "פורסם", status: "published", tags: ["shared"] });
  write("philosopher", DRAFT_SLUG, { ...base, title: DRAFT_TITLE, status: "draft", tags: ["draft-only-tag"], series: { slug: "draft-series", order: 1 } }, "משפט-סודי-מהטיוטה");
  vi.stubEnv("CONTENT_DIR", tmp);
});
afterAll(() => {
  vi.unstubAllEnvs();
  fs.rmSync(tmp, { recursive: true, force: true });
});
afterEach(() => {
  vi.stubEnv("PREVIEW_DRAFTS", "");
  vi.stubEnv("VERCEL", "");
});

const on = () => {
  vi.stubEnv("PREVIEW_DRAFTS", "1");
  vi.stubEnv("VERCEL", "");
};

describe("previewDrafts()", () => {
  it("is on only with PREVIEW_DRAFTS=1 and no VERCEL", () => {
    expect(previewDrafts({ PREVIEW_DRAFTS: "1" })).toBe(true);
    expect(previewDrafts({})).toBe(false);
    expect(previewDrafts({ PREVIEW_DRAFTS: "true" })).toBe(false);
  });
  it("is ignored whenever VERCEL is set (any value)", () => {
    for (const v of ["1", "true", "0"]) expect(previewDrafts({ PREVIEW_DRAFTS: "1", VERCEL: v })).toBe(false);
  });
  it("on Vercel the pages get no draft even with the flag", () => {
    vi.stubEnv("PREVIEW_DRAFTS", "1");
    vi.stubEnv("VERCEL", "1");
    expect(pageItems().map((i) => i.slug)).not.toContain(DRAFT_SLUG);
    expect(content.philosopherPosts().map((i) => i.slug)).not.toContain(DRAFT_SLUG);
  });
});

describe("with the flag on", () => {
  it("the page helpers include the draft (lists, series, tags)", () => {
    on();
    expect(content.philosopherPosts().map((i) => i.slug)).toContain(DRAFT_SLUG);
    expect(content.seriesOf("philosopher")).toContain("draft-series");
    expect(content.allTags()).toContain("draft-only-tag");
  });

  it("getPublished(), RSS, the sitemap and the digest still have no draft", () => {
    on();
    expect(getPublished().map((i) => i.slug)).toEqual([PUB_SLUG]);
    const feeds = FEEDS.map((f) => renderFeed(f)).join("\n");
    expect(feeds).toContain(PUB_SLUG);
    const map = sitemap().map((e) => e.url).join("\n") + publicRoutes().join("\n");
    expect(map).toContain(PUB_SLUG);
    const digest = selectDigestItems(getPublished(), NOW).map((i) => i.slug);
    expect(digest).toEqual([PUB_SLUG]);
    expect(selectDigestItems(getItems({ includeDrafts: true }), NOW).map((i) => i.slug)).toEqual([PUB_SLUG]);
    for (const [name, text] of Object.entries({ feeds, map, digest: digest.join(" ") }))
      for (const s of [DRAFT_SLUG, DRAFT_TITLE, "draft-series", "draft-only-tag", "משפט-סודי-מהטיוטה"])
        expect(text.includes(s) || text.includes(encodeURIComponent(s)), `${s} in ${name}`).toBe(false);
  });

  it("the public routes that feed the digest read getPublished() (source check)", () => {
    for (const f of ["src/app/api/cron/digest/route.ts", "src/app/api/admin/newsletter/route.ts", "src/lib/rss.ts", "src/lib/routes.ts"]) {
      const src = fs.readFileSync(path.join(WEB, f), "utf8");
      expect(src, f).toMatch(/getPublished\(/);
      expect(src, f).not.toMatch(/pageItems|previewDrafts|includeDrafts/);
    }
  });
});

describe("draft marks", () => {
  it("a draft gets the tag and the banner; a published item gets neither", () => {
    expect(renderToStaticMarkup(DraftTag({ item: { status: "draft" } })!)).toContain(DRAFT_LABEL);
    expect(renderToStaticMarkup(DraftBanner({ item: { status: "draft" } })!)).toContain(DRAFT_LABEL);
    expect(DraftTag({ item: { status: "published" } })).toBeNull();
    expect(DraftBanner({ item: { status: "published" } })).toBeNull();
  });
});

describe("staged covers", () => {
  const slug = "preview-cover-test";
  const staged = path.join(WEB, "scripts/images/proposed", slug, "cover.webp");
  beforeAll(() => {
    fs.mkdirSync(path.dirname(staged), { recursive: true });
    fs.writeFileSync(staged, "RIFF0000WEBP");
  });
  afterAll(() => fs.rmSync(path.dirname(staged), { recursive: true, force: true }));

  it("show only in preview, through /preview-media; never with VERCEL set", () => {
    const src = `/media/${slug}/cover.webp`;
    expect(coverUrl(src, { PREVIEW_DRAFTS: "1" })).toBe(`/preview-media/${slug}/`);
    expect(coverUrl(src, {})).toBeUndefined();
    expect(coverUrl(src, { PREVIEW_DRAFTS: "1", VERCEL: "1" })).toBeUndefined();
  });

  it("/preview-media/<slug>/ is a 404 outside preview and serves the WebP inside it", async () => {
    const { GET } = await import("@/app/preview-media/[slug]/route");
    const call = () => GET(new Request(`http://localhost/preview-media/${slug}/`), { params: Promise.resolve({ slug }) });
    expect((await call()).status).toBe(404);
    vi.stubEnv("PREVIEW_DRAFTS", "1");
    vi.stubEnv("VERCEL", "1");
    expect((await call()).status).toBe(404);
    on();
    const res = await call();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/webp");
    const bad = await GET(new Request("http://localhost/preview-media/x/"), { params: Promise.resolve({ slug: "../../etc" }) });
    expect(bad.status).toBe(404);
  });
});
