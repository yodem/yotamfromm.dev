import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import matter from "gray-matter";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { makeCsrfToken } from "../../src/lib/csrf";
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

// The local content editor over web/content/items/<mode>/<slug>.md (the Keystatic fallback, see the Phase 3 report).
// Drafts are visible; status is a field Yotam sets, so publishing is his click. Every save is checked against ContentItem.
const session = vi.hoisted(() => ({ current: null as null | { user: { uid: string; githubId?: string; name?: string | null } } }));
vi.mock("@/lib/session", () => ({ getSession: async () => session.current }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const ADMIN = { user: { uid: "stub:1001", githubId: "1001", name: "Yotam" } };
const SECRET = "e2e-stub-secret-not-for-production";
let dir: string;

const imported = `---
mode: together
type: post
title: יהדוטכנולוגיה, חלק א
summary: ""
category: טכנולוגיה ויהדות
series:
  slug: yahadutechnologia
  order: 1
tags: [ai]
lang: he
status: draft
publishedAt: "2026-09-01"
image:
  src: /media/yahadut/cover.webp
  alt: דף גמרא ליד מסוף
  prompt: a page beside a terminal
  provider: placeholder
source:
  kind: drive
  ref: 1NI5-VpdFkgcOrhXjDvbBsqg5TSUbeotJjCzRI4-TJ_8
  note: imported
sample: true
---
גוף הטקסט.
`;

beforeEach(() => {
  vi.resetModules();
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "admin-content-"));
  fs.mkdirSync(path.join(dir, "items", "together"), { recursive: true });
  fs.writeFileSync(path.join(dir, "items", "together", "yahadut-1.md"), imported);
  vi.stubEnv("CONTENT_DIR", dir);
  vi.stubEnv("E2E_STUB", "1");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("ADMIN_GITHUB_ID", "1001");
  session.current = ADMIN;
});
afterEach(() => {
  vi.unstubAllEnvs();
  fs.rmSync(dir, { recursive: true, force: true });
});

const base = {
  intent: "edit",
  mode: "together",
  slug: "yahadut-1",
  type: "post",
  title: "יהדוטכנולוגיה, חלק א",
  summary: "תקציר חדש",
  category: "טכנולוגיה ויהדות",
  seriesSlug: "yahadutechnologia",
  seriesOrder: "1",
  tags: "ai, תלמוד",
  status: "draft",
  publishedAt: "2026-09-01",
  comments: "on",
  abstract: "",
  body: "גוף הטקסט, ערוך.",
};
function post(fields: Record<string, string>, headers: Record<string, string> = {}) {
  const form = new URLSearchParams({ csrf: makeCsrfToken(SECRET, ADMIN.user.uid), ...fields });
  return new Request("http://localhost/api/admin/items/", {
    method: "POST",
    headers: { host: "localhost", origin: "http://localhost", "content-type": "application/x-www-form-urlencoded", ...headers },
    body: form.toString(),
  });
}
const readFile = (mode: string, slug: string) => matter(fs.readFileSync(path.join(dir, "items", mode, `${slug}.md`), "utf8"));

describe("POST /api/admin/items (save one content item)", () => {
  it("edits an imported draft and keeps every field the form does not show (source, sample, image)", async () => {
    const { POST } = await import("@/app/api/admin/items/route");
    const res = await POST(post(base));
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe("/admin/content/item/?mode=together&slug=yahadut-1&saved=1");
    const f = readFile("together", "yahadut-1");
    expect(f.data.summary).toBe("תקציר חדש");
    expect(f.data.tags).toEqual(["ai", "תלמוד"]);
    expect(f.data.source).toEqual({ kind: "drive", ref: "1NI5-VpdFkgcOrhXjDvbBsqg5TSUbeotJjCzRI4-TJ_8", note: "imported" });
    expect(f.data.sample).toBe(true);
    expect(f.data.image.prompt).toBe("a page beside a terminal");
    expect(f.data.status).toBe("draft");
    expect(f.content.trim()).toBe("גוף הטקסט, ערוך.");
    const { getItems } = await import("@/lib/items");
    expect(getItems({ includeDrafts: true }).map((i) => i.slug)).toEqual(["yahadut-1"]); // still a valid item
    expect(getItems()).toEqual([]); // and still a draft
  });

  it("publishing is a status change by the admin's click", async () => {
    const { POST } = await import("@/app/api/admin/items/route");
    await POST(post({ ...base, status: "published" }));
    const { getPublished } = await import("@/lib/items");
    expect(getPublished().map((i) => i.slug)).toEqual(["yahadut-1"]);
  });

  it("creates a new draft under items/<mode>/ and refuses to overwrite an existing slug", async () => {
    const { POST } = await import("@/app/api/admin/items/route");
    const created = await POST(post({ ...base, intent: "create", mode: "philosopher", slug: "al-hazman", type: "article", abstract: "תקציר המאמר", seriesSlug: "", seriesOrder: "" }));
    expect(created.headers.get("location")).toBe("/admin/content/item/?mode=philosopher&slug=al-hazman&saved=1");
    const f = readFile("philosopher", "al-hazman");
    expect(f.data.mode).toBe("philosopher");
    expect(f.data.lang).toBe("he");
    expect(f.data.status).toBe("draft");
    expect(f.data.abstract).toBe("תקציר המאמר");
    expect(f.data.series).toBeUndefined();
    expect(f.data.source).toEqual({ kind: "manual", ref: "admin" });
    const again = await POST(post({ ...base, intent: "create" }));
    expect(again.headers.get("location")).toContain("error=exists");
    expect(readFile("together", "yahadut-1").data.summary).toBe(""); // untouched
  });

  it("an invalid form writes nothing (a bad file would break every page)", async () => {
    const { POST } = await import("@/app/api/admin/items/route");
    for (const bad of [{ slug: "../../etc" }, { publishedAt: "1.9.2026" }, { title: "" }, { mode: "phil" }, { type: "tweet" }, { seriesSlug: "s", seriesOrder: "0" }]) {
      const res = await POST(post({ ...base, ...bad }));
      expect(res.status, JSON.stringify(bad)).toBe(303);
      expect(res.headers.get("location"), JSON.stringify(bad)).toContain("error=invalid");
    }
    expect(fs.readFileSync(path.join(dir, "items", "together", "yahadut-1.md"), "utf8")).toBe(imported);
  });

  it("refuses a missing CSRF token or a cross-site origin", async () => {
    const { POST } = await import("@/app/api/admin/items/route");
    expect((await POST(post({ ...base, csrf: "" }))).status).toBe(403);
    expect((await POST(post(base, { origin: "https://evil.example" }))).status).toBe(403);
  });
});

describe("/admin/content pages", () => {
  it("lists drafts with their mode, type, status and sample mark", async () => {
    const { default: Page } = await import("@/app/admin/content/page");
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("יהדוטכנולוגיה, חלק א");
    expect(html).toContain("טיוטה");
    expect(html).toContain("דוגמה");
    expect(html).toMatch(/\/admin\/content\/together-posts\/yahadut-1\/?"/); // the entry editor (G23)
  });

  it("the edit form has a label for every field and a status select with draft and published", async () => {
    const { default: Page } = await import("@/app/admin/content/item/page");
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ mode: "together", slug: "yahadut-1" }) }));
    for (const name of ["title", "summary", "category", "tags", "status", "publishedAt", "body", "type"]) {
      const id = html.match(new RegExp(`name="${name}"[^>]*id="([^"]+)"|id="([^"]+)"[^>]*name="${name}"`));
      expect(id, name).toBeTruthy();
      expect(html, name).toContain(`for="${id![1] ?? id![2]}"`);
    }
    expect(html).toMatch(/<option value="draft"[^>]*selected=""/);
    expect(html).toContain('value="published"');
    expect(html).toContain("גוף הטקסט.");
  });
});
