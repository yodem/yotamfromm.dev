// CMS entry editor and Media Library routes (G23 part 2): auth (401/403), Origin and CSRF on every mutation,
// validation errors, create (and "exists"), publish promotes the staged cover and unpublish withdraws it, the cover
// and source note land in the item, uploads are sniffed, capped, renamed and kept inside public/media/library,
// staged covers are served only through the guard, and regenerate never runs without a brief or a provider.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import matter from "gray-matter";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeCsrfToken } from "../../src/lib/csrf";
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

const session = vi.hoisted(() => ({ current: null as null | { user: { uid: string; githubId?: string; name?: string | null } } }));
vi.mock("@/lib/session", () => ({ getSession: async () => session.current }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const ADMIN = { user: { uid: "stub:1001", githubId: "1001", name: "Yotam" } };
const SECRET = "e2e-stub-secret-not-for-production";
const CSRF = makeCsrfToken(SECRET, ADMIN.user.uid);
let dir: string;
let staging: string;
let pub: string;

const existing = `---
mode: philosopher
type: post
title: על הזמן
summary: ""
category: פילוסופיה
tags: [זמן]
lang: he
status: draft
publishedAt: "2026-09-01"
source:
  kind: drive
  ref: abc
---
גוף.
`;

beforeEach(() => {
  vi.resetModules();
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "cms-editor-"));
  staging = path.join(dir, "staging");
  pub = path.join(dir, "public-media");
  fs.mkdirSync(path.join(dir, "content", "items", "philosopher"), { recursive: true });
  fs.writeFileSync(path.join(dir, "content", "items", "philosopher", "al-hazman.md"), existing);
  fs.mkdirSync(path.join(staging, "al-hazman"), { recursive: true });
  fs.writeFileSync(path.join(staging, "al-hazman", "cover.webp"), "RIFF0000WEBPstaged");
  fs.writeFileSync(path.join(staging, "al-hazman", "cover.prompt.txt"), "a clock melting on a page");
  fs.mkdirSync(pub, { recursive: true });
  vi.stubEnv("CONTENT_DIR", path.join(dir, "content"));
  vi.stubEnv("COVER_STAGING_DIR", staging);
  vi.stubEnv("COVER_PUBLIC_DIR", pub);
  vi.stubEnv("E2E_STUB", "1");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("ADMIN_GITHUB_ID", "1001");
  vi.stubEnv("AUTH_SECRET", "");
  session.current = ADMIN;
});
afterEach(() => {
  vi.unstubAllEnvs();
  fs.rmSync(dir, { recursive: true, force: true });
});

const H = { host: "127.0.0.1:4400", origin: "http://127.0.0.1:4400" };
const jsonReq = (url: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`http://127.0.0.1:4400${url}`, { method: "POST", headers: { ...H, "content-type": "application/json", ...headers }, body: JSON.stringify(body) });

const baseDraft = {
  mode: "philosopher",
  type: "post",
  slug: "al-hazman",
  title: "על הזמן",
  summary: "תקציר",
  category: "פילוסופיה",
  seriesSlug: "",
  seriesOrder: "",
  tags: ["זמן", "אגוסטינוס"],
  status: "draft",
  publishedAt: "2026-09-01",
  comments: true,
  abstract: "",
  body: "## פרק\nגוף ערוך.",
  coverSrc: "",
  coverAlt: "",
  coverPrompt: "",
  coverProvider: "manual",
  sourceNote: "",
};
const entries = async () => (await import("../../src/app/api/admin/entries/route")).POST;
const readItemFile = (slug: string) => matter(fs.readFileSync(path.join(dir, "content", "items", "philosopher", `${slug}.md`), "utf8"));

describe("POST /api/admin/entries/", () => {
  it("401 signed out, 403 for anyone else, 403 cross-origin, 403 without the CSRF token, 415 for a form post", async () => {
    const POST = await entries();
    const body = { csrf: CSRF, intent: "edit", collection: "philosopher-posts", draft: baseDraft };
    session.current = null;
    expect((await POST(jsonReq("/api/admin/entries/", body))).status).toBe(401);
    session.current = { user: { uid: "stub:2", githubId: "2", name: "x" } };
    expect((await POST(jsonReq("/api/admin/entries/", body))).status).toBe(403);
    session.current = ADMIN;
    expect((await POST(jsonReq("/api/admin/entries/", body, { origin: "https://evil.example" }))).status).toBe(403);
    expect((await POST(jsonReq("/api/admin/entries/", { ...body, csrf: "x" }))).status).toBe(403);
    const form = new Request("http://127.0.0.1:4400/api/admin/entries/", { method: "POST", headers: { ...H, "content-type": "application/x-www-form-urlencoded" }, body: "csrf=x" });
    expect((await POST(form)).status).toBe(415);
    expect(readItemFile("al-hazman").content.trim()).toBe("גוף.");
  });

  it("503 outside the local editor mode (Vercel)", async () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("AUTH_SECRET", "s");
    const POST = await entries();
    const res = await POST(jsonReq("/api/admin/entries/", { csrf: CSRF, intent: "edit", collection: "philosopher-posts", draft: baseDraft }));
    expect([401, 503]).toContain(res.status);
  });

  it("validation errors come back per field (422) and nothing is written", async () => {
    const POST = await entries();
    const res = await POST(jsonReq("/api/admin/entries/", { csrf: CSRF, intent: "edit", collection: "philosopher-posts", draft: { ...baseDraft, title: "", seriesSlug: "s", seriesOrder: "", coverSrc: "/media/al-hazman/cover.webp" } }));
    expect(res.status).toBe(422);
    const data = (await res.json()) as { fields: Record<string, string> };
    expect(Object.keys(data.fields).sort()).toEqual(["coverAlt", "seriesOrder", "title"]);
    expect(readItemFile("al-hazman").data.title).toBe("על הזמן");
  });

  it("a type outside the collection is rejected (an article belongs to Articles)", async () => {
    const POST = await entries();
    const res = await POST(jsonReq("/api/admin/entries/", { csrf: CSRF, intent: "edit", collection: "philosopher-posts", draft: { ...baseDraft, type: "article" } }));
    expect(res.status).toBe(422);
  });

  it("non-item collections and unknown ones are 400", async () => {
    const POST = await entries();
    for (const collection of ["cv", "series", "nope"]) {
      expect((await POST(jsonReq("/api/admin/entries/", { csrf: CSRF, intent: "edit", collection, draft: baseDraft }))).status).toBe(400);
    }
  });

  it("edit keeps the file's source and saves the cover and source note", async () => {
    const POST = await entries();
    const res = await POST(
      jsonReq("/api/admin/entries/", {
        csrf: CSRF,
        intent: "edit",
        collection: "philosopher-posts",
        draft: { ...baseDraft, coverSrc: "/media/al-hazman/cover.webp", coverAlt: "שעון נמס על דף", coverPrompt: "a clock", coverProvider: "codex", sourceNote: "הרצאה" },
      }),
    );
    expect(res.status).toBe(200);
    const f = readItemFile("al-hazman");
    expect(f.data.tags).toEqual(["זמן", "אגוסטינוס"]);
    expect(f.data.image).toEqual({ src: "/media/al-hazman/cover.webp", alt: "שעון נמס על דף", prompt: "a clock", provider: "codex" });
    expect(f.data.source).toEqual({ kind: "drive", ref: "abc", note: "הרצאה" });
    expect(f.content).toContain("גוף ערוך.");
    // still a draft: the staged cover never reached public/media
    expect(fs.existsSync(path.join(pub, "al-hazman", "cover.webp"))).toBe(false);
  });

  it("publish promotes the staged cover; back to draft withdraws it", async () => {
    const POST = await entries();
    const draft = { ...baseDraft, coverSrc: "/media/al-hazman/cover.webp", coverAlt: "שעון", coverPrompt: "p", coverProvider: "codex" };
    let res = await POST(jsonReq("/api/admin/entries/", { csrf: CSRF, intent: "edit", collection: "philosopher-posts", draft: { ...draft, status: "published" } }));
    let data = (await res.json()) as { status: string; cover: string };
    expect(data).toMatchObject({ status: "published", cover: "promoted" });
    expect(fs.existsSync(path.join(pub, "al-hazman", "cover.webp"))).toBe(true);
    expect(fs.existsSync(path.join(pub, "al-hazman", "cover.prompt.txt"))).toBe(false);
    expect(readItemFile("al-hazman").data.status).toBe("published");
    res = await POST(jsonReq("/api/admin/entries/", { csrf: CSRF, intent: "edit", collection: "philosopher-posts", draft }));
    data = (await res.json()) as { status: string; cover: string };
    expect(data).toMatchObject({ status: "draft", cover: "withdrawn" });
    expect(fs.existsSync(path.join(pub, "al-hazman", "cover.webp"))).toBe(false);
  });

  it("publishing through the editor runs the safety gate (bulk publish's patterns), and so does saving a draft", async () => {
    const POST = await entries();
    const bad = { ...baseDraft, body: "גוף\nשרת 10.1.2.3 בפנים", status: "published" };
    const res = await POST(jsonReq("/api/admin/entries/", { csrf: CSRF, intent: "edit", collection: "philosopher-posts", draft: bad }));
    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({ ok: false, error: "safety" });
    expect(readItemFile("al-hazman").data.status).toBe("draft");
    expect(readItemFile("al-hazman").content).not.toContain("10.1.2.3");
    const draft = await POST(jsonReq("/api/admin/entries/", { csrf: CSRF, intent: "edit", collection: "philosopher-posts", draft: { ...bad, status: "draft" } }));
    expect(draft.status).toBe(422);
    expect(await draft.json()).toMatchObject({ ok: false, error: "safety" });
    expect(readItemFile("al-hazman").content).not.toContain("10.1.2.3");
  });

  it("a new cover prompt is scanned too: a key in it is refused, also in a draft", async () => {
    const POST = await entries();
    const draft = { ...baseDraft, coverSrc: "/media/al-hazman/cover.webp", coverAlt: "x", coverPrompt: "a desk, api_key=abc123", status: "draft" };
    const res = await POST(jsonReq("/api/admin/entries/", { csrf: CSRF, intent: "edit", collection: "philosopher-posts", draft }));
    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({ ok: false, error: "safety" });
    expect(JSON.stringify(readItemFile("al-hazman").data)).not.toContain("abc123");
  });

  it("text the repo already holds does not stop a take-down or an edit; new text beside it is still scanned", async () => {
    const f = path.join(dir, "content", "items", "philosopher", "al-hazman.md");
    const { data } = matter(fs.readFileSync(f, "utf8"));
    const image = { src: "/media/al-hazman/cover.webp", alt: "x", prompt: "a wiki page about sefaria", provider: "manual" };
    fs.writeFileSync(f, matter.stringify("שרת 10.1.2.3 בפנים\n", { ...data, status: "published", image }));
    const POST = await entries();
    const save = (draft: object) =>
      POST(jsonReq("/api/admin/entries/", { csrf: CSRF, intent: "edit", collection: "philosopher-posts", draft: { ...baseDraft, coverSrc: image.src, coverAlt: "x", coverPrompt: image.prompt, ...draft } }));
    expect((await save({ status: "published", body: "שרת 10.1.2.3 בפנים" })).status).toBe(422);
    expect((await save({ status: "draft", body: "שרת 10.1.2.3 בפנים", summary: "password: hunter2" })).status).toBe(422);
    expect((await save({ status: "draft", body: "שרת 10.1.2.3 בפנים" })).status).toBe(200);
    expect(readItemFile("al-hazman").data.status).toBe("draft");
    expect((await save({ status: "draft", body: "גוף נקי" })).status).toBe(200); // the old prompt does not lock the item
  });

  it("the slug and the series slug are scanned too, in a draft and when publishing", async () => {
    const POST = await entries();
    const save = (intent: string, draft: object) =>
      POST(jsonReq("/api/admin/entries/", { csrf: CSRF, intent, collection: "philosopher-posts", draft: { ...baseDraft, ...draft } }));
    for (const status of ["draft", "published"]) {
      const slug = await save("create", { slug: "sc-12345", status });
      expect(slug.status).toBe(422);
      expect(await slug.json()).toMatchObject({ ok: false, error: "safety" });
      const series = await save("edit", { seriesSlug: "sc-12345", seriesOrder: "1", status });
      expect(series.status).toBe(422);
      expect(await series.json()).toMatchObject({ ok: false, error: "safety" });
    }
    expect(fs.existsSync(path.join(dir, "content", "items", "philosopher", "sc-12345.md"))).toBe(false);
    expect(readItemFile("al-hazman").data.series).toBeUndefined();
  });

  it("a slug with an ordinary word that ends in sk is not taken for a key", async () => {
    const POST = await entries();
    const draft = { ...baseDraft, slug: "task-lists-for-a-long-day", seriesSlug: "desk-notes-from-the-library", seriesOrder: "1", coverSrc: "/media/library/desk-picture-for-the-home-page-0a1b2c3d.webp", coverAlt: "x" };
    const res = await POST(jsonReq("/api/admin/entries/", { csrf: CSRF, intent: "create", collection: "philosopher-posts", draft }));
    expect(res.status).toBe(200);
  });

  it("without the patterns file every save is refused", async () => {
    vi.stubEnv("SAFETY_PATTERNS_FILE", path.join(dir, "missing.txt"));
    const POST = await entries();
    const res = await POST(jsonReq("/api/admin/entries/", { csrf: CSRF, intent: "edit", collection: "philosopher-posts", draft: baseDraft }));
    expect(res.status).toBe(422);
  });

  it("another item's managed cover cannot be saved as this item's cover", async () => {
    const POST = await entries();
    const draft = { ...baseDraft, coverSrc: "/media/other-item/cover.webp", coverAlt: "x" };
    const res = await POST(jsonReq("/api/admin/entries/", { csrf: CSRF, intent: "edit", collection: "philosopher-posts", draft }));
    expect(res.status).toBe(422);
    expect(Object.keys(((await res.json()) as { fields: Record<string, string> }).fields)).toEqual(["coverSrc"]);
  });

  it("create writes a new item in the collection's mode; a taken slug is refused", async () => {
    const POST = await entries();
    const res = await POST(jsonReq("/api/admin/entries/", { csrf: CSRF, intent: "create", collection: "articles", draft: { ...baseDraft, type: "article", slug: "maamar", abstract: "תקציר המאמר" } }));
    expect(res.status).toBe(200);
    const f = readItemFile("maamar");
    expect(f.data).toMatchObject({ mode: "philosopher", type: "article", status: "draft", abstract: "תקציר המאמר", source: { kind: "manual", ref: "admin" } });
    const again = await POST(jsonReq("/api/admin/entries/", { csrf: CSRF, intent: "create", collection: "philosopher-posts", draft: baseDraft }));
    expect(again.status).toBe(422); // al-hazman is taken in this mode
  });

  it("a hostile slug or mode never reaches the file system", async () => {
    const POST = await entries();
    for (const slug of ["../../etc/x", "a/b", "A"]) {
      const res = await POST(jsonReq("/api/admin/entries/", { csrf: CSRF, intent: "create", collection: "philosopher-posts", draft: { ...baseDraft, slug } }));
      expect(res.status).toBe(422);
    }
    const res = await POST(jsonReq("/api/admin/entries/", { csrf: CSRF, intent: "create", collection: "philosopher-posts", draft: { ...baseDraft, mode: "../x", slug: "x" } }));
    expect(res.status).toBe(400);
  });
});

describe("POST /api/admin/entries/preview/", () => {
  it("renders through the site's Markdown pipeline (raw HTML and javascript: links dropped)", async () => {
    const { POST } = await import("../../src/app/api/admin/entries/preview/route");
    const res = await POST(jsonReq("/api/admin/entries/preview/", { csrf: CSRF, body: "## פרק\n<script>alert(1)</script>\n[x](javascript:alert(1))" }));
    const { html } = (await res.json()) as { html: string };
    expect(html).toContain("<h2>פרק</h2>");
    expect(html).not.toContain("<script");
    expect(html).not.toContain("javascript:");
    expect((await POST(jsonReq("/api/admin/entries/preview/", { csrf: "bad", body: "x" }))).status).toBe(403);
  });
});

describe("Media Library", () => {
  const png = () => sharp({ create: { width: 64, height: 36, channels: 3, background: { r: 40, g: 90, b: 180 } } }).png().toBuffer();
  const upload = (file: Blob, fields: Record<string, string> = {}, headers: Record<string, string> = {}) => {
    const fd = new FormData();
    fd.set("csrf", CSRF);
    for (const [k, v] of Object.entries(fields)) fd.set(k, v);
    fd.set("file", file, "My Photo!.png");
    return new Request("http://127.0.0.1:4400/api/admin/media/", { method: "POST", headers: { ...H, ...headers }, body: fd });
  };

  it("lists the staged cover with its prompt, through the guarded thumbnail route", async () => {
    const { GET } = await import("../../src/app/api/admin/media/route");
    const res = await GET(new Request("http://127.0.0.1:4400/api/admin/media/?q=clock"));
    const { items } = (await res.json()) as { items: { kind: string; src: string; thumb: string; prompt: string }[] };
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ kind: "staged", src: "/media/al-hazman/cover.webp", prompt: "a clock melting on a page" });
    expect(items[0].thumb.startsWith("/api/admin/media/file/?slug=al-hazman")).toBe(true);
    session.current = null;
    expect((await GET(new Request("http://127.0.0.1:4400/api/admin/media/"))).status).toBe(401);
  });

  it("serves a staged cover only to the admin, and never outside the staging folder", async () => {
    const { GET } = await import("../../src/app/api/admin/media/file/route");
    const ok = await GET(new Request("http://127.0.0.1:4400/api/admin/media/file/?slug=al-hazman"));
    expect(ok.status).toBe(200);
    expect(ok.headers.get("content-type")).toBe("image/webp");
    expect(ok.headers.get("cache-control")).toContain("no-store");
    expect((await GET(new Request("http://127.0.0.1:4400/api/admin/media/file/?slug=../staging"))).status).toBe(404);
    session.current = { user: { uid: "stub:2", githubId: "2" } };
    expect((await GET(new Request("http://127.0.0.1:4400/api/admin/media/file/?slug=al-hazman"))).status).toBe(403);
  });

  it("uploads a PNG as a WebP under public/media/library with a slugified, hashed name", async () => {
    const { POST } = await import("../../src/app/api/admin/media/route");
    const res = await POST(upload(new Blob([new Uint8Array(await png())], { type: "image/png" })));
    expect(res.status).toBe(201);
    const { entry } = (await res.json()) as { entry: { src: string } };
    expect(entry.src).toMatch(/^\/media\/library\/my-photo-[0-9a-f]{8}\.webp$/);
    const file = path.join(pub, entry.src.replace(/^\/media\//, ""));
    const meta = await sharp(file).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.exif).toBeUndefined();
  });

  it("refuses SVG and other non-images by their bytes, oversize files, cross-origin and missing CSRF", async () => {
    const { POST } = await import("../../src/app/api/admin/media/route");
    const svg = new Blob(['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'], { type: "image/png" });
    expect((await POST(upload(svg))).status).toBe(415);
    const big = new Blob([new Uint8Array(8 * 1024 * 1024 + 10)], { type: "image/png" });
    expect((await POST(upload(big))).status).toBe(413);
    const good = new Blob([new Uint8Array(await png())], { type: "image/png" });
    expect((await POST(upload(good, {}, { origin: "https://evil.example" }))).status).toBe(403);
    const fd = new FormData();
    fd.set("file", good, "x.png");
    expect((await POST(new Request("http://127.0.0.1:4400/api/admin/media/", { method: "POST", headers: H, body: fd }))).status).toBe(403);
    expect(fs.existsSync(path.join(pub, "library")) ? fs.readdirSync(path.join(pub, "library")) : []).toEqual([]);
  });

  it("an upload whose name holds a key is refused", async () => {
    const { POST } = await import("../../src/app/api/admin/media/route");
    const res = await POST(upload(new Blob([new Uint8Array(await png())], { type: "image/png" }), { name: "sk-abcdefghij1234567890" }));
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ ok: false, error: "name" });
  });

  it("the final upload name is scanned, not only the typed one", async () => {
    const { POST } = await import("../../src/app/api/admin/media/route");
    const send = async (name: string) => POST(upload(new Blob([new Uint8Array(await png())], { type: "image/png" }), { name }));
    const res = await send("sc 12345"); // passes as typed; slugified it is sc-12345
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ ok: false, error: "name" });
    for (const ok of ["desk picture for the home page", "desk-picture-for-the-home-page.png"]) expect((await send(ok)).status).toBe(201);
  });

  it("a hostile upload name stays inside public/media/library", async () => {
    const { POST } = await import("../../src/app/api/admin/media/route");
    const res = await POST(upload(new Blob([new Uint8Array(await png())], { type: "image/png" }), { name: "../../../content/items/x" }));
    expect(res.status).toBe(201);
    const { entry } = (await res.json()) as { entry: { src: string } };
    expect(entry.src).toMatch(/^\/media\/library\/content-items-x-[0-9a-f]{8}\.webp$/);
    expect(fs.readdirSync(path.join(dir, "content", "items"))).toEqual(["philosopher"]);
  });
});

describe("regenerate cover", () => {
  it("the route refuses an item with no image brief, and bad input", async () => {
    const { POST } = await import("../../src/app/api/admin/media/regenerate/route");
    let res = await POST(jsonReq("/api/admin/media/regenerate/", { csrf: CSRF, mode: "philosopher", slug: "no-such-brief-zz" }));
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ error: "noBrief" });
    res = await POST(jsonReq("/api/admin/media/regenerate/", { csrf: CSRF, mode: "x", slug: "../a" }));
    expect(res.status).toBe(400);
    expect((await POST(jsonReq("/api/admin/media/regenerate/", { csrf: "no", mode: "philosopher", slug: "a" }))).status).toBe(403);
  });

  it("unavailable provider → no run; one run at a time; the child env is an allowlist without secrets", async () => {
    const { regenerateCover, regenerateEnv } = await import("../../src/lib/cms/editor/media");
    const run = vi.fn(async () => ({ code: 0 }));
    const base = { hasBrief: () => true, env: {}, run };
    expect(await regenerateCover("philosopher", "al-hazman", { ...base, providerAvailable: async () => false })).toEqual({ ok: false, error: "unavailable" });
    expect(run).not.toHaveBeenCalled();
    let release!: () => void;
    const slow = regenerateCover("philosopher", "al-hazman", { ...base, providerAvailable: () => new Promise<boolean>((r) => (release = () => r(true))) });
    expect(await regenerateCover("philosopher", "al-hazman", { ...base, providerAvailable: async () => true })).toEqual({ ok: false, error: "busy" });
    release();
    expect((await slow).ok).toBe(true);
    expect(run).toHaveBeenCalledWith(["philosopher", "al-hazman"], {});
    const env = regenerateEnv({ PATH: "/bin", HOME: "/h", IMAGE_PROVIDER: "codex", AUTH_SECRET: "s", DATABASE_URL: "d", RESEND_API_KEY: "r", GEMINI_API_KEY: "g", PIPELINE_WEBHOOK_SECRET: "w" });
    expect(env).toEqual({ PATH: "/bin", HOME: "/h", IMAGE_PROVIDER: "codex" });
    const failed = await regenerateCover("philosopher", "al-hazman", { ...base, providerAvailable: async () => true, run: async () => ({ code: 1 }) });
    expect(failed).toEqual({ ok: false, error: "failed" });
  });
});
