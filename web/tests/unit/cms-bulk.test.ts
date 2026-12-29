// G23: bulk actions on a collection list, through the real route (POST /api/admin/cms/bulk).
// Auth: allowlist, Origin and Fetch-Metadata, CSRF and a strict field allowlist on every call. Publish runs the
// safety gate and promotes the cover; unpublish and trash withdraw it first; trash is a move out of content/items;
// labels must belong to the items' mode; a batch with one bad id writes nothing; flagged CV facts are held.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import matter from "gray-matter";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeCsrfToken } from "../../src/lib/csrf";
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

const session = vi.hoisted(() => ({ current: null as null | { user: { uid: string; githubId?: string; name?: string | null } } }));
vi.mock("@/lib/session", () => ({ getSession: async () => session.current }));
const revalidated = vi.hoisted(() => ({ n: 0 }));
vi.mock("next/cache", () => ({ revalidatePath: () => void revalidated.n++ }));

const ADMIN = { user: { uid: "stub:1001", githubId: "1001", name: "Yotam" } };
const OTHER = { user: { uid: "stub:2002", githubId: "2002", name: "Someone" } };
const SECRET = "e2e-stub-secret-not-for-production";
let dir: string;
let staging: string;
let pub: string;

function write(mode: string, slug: string, fields: Record<string, unknown> = {}, body = "גוף הטקסט.") {
  fs.mkdirSync(path.join(dir, "items", mode), { recursive: true });
  const data = {
    mode,
    type: "post",
    title: "כותרת",
    summary: "",
    category: "kabbalah",
    tags: [],
    lang: "he",
    status: "draft",
    publishedAt: "2026-09-01",
    image: { src: `/media/${slug}/cover.webp`, alt: "תיאור", prompt: "p", provider: "placeholder" },
    ...fields,
  };
  fs.writeFileSync(path.join(dir, "items", mode, `${slug}.md`), matter.stringify(body + "\n", data));
}
const read = (mode: string, slug: string) => matter(fs.readFileSync(path.join(dir, "items", mode, `${slug}.md`), "utf8"), {});
const stage = (slug: string) => {
  fs.mkdirSync(path.join(staging, slug), { recursive: true });
  fs.writeFileSync(path.join(staging, slug, "cover.webp"), "webp");
};

beforeEach(() => {
  vi.resetModules();
  revalidated.n = 0;
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "cms-bulk-"));
  staging = path.join(dir, "proposed");
  pub = path.join(dir, "public-media");
  fs.writeFileSync(
    path.join(dir, "labels.json"),
    JSON.stringify({
      version: 1,
      categories: {
        kabbalah: { he: "קבלה", modes: ["philosopher"] },
        "bible-and-interpretation": { he: "מקרא ופרשנות", modes: ["philosopher", "together"] },
        "dev-only": { he: "פיתוח", modes: ["developer"] },
      },
      series: {
        "jewish-philosophy": { he: "מחשבת ישראל", mode: "philosopher" },
        yahadutechnologia: { he: "יהדוטכנולוגיה", mode: "together" },
      },
    }),
  );
  fs.writeFileSync(
    path.join(dir, "cv-facts.json"),
    JSON.stringify({
      note: "n",
      facts: [
        { id: "ok-1", text: "תואר ראשון", status: "draft", cv: "main", flags: [] },
        { id: "held-1", text: "מספר", status: "draft", cv: "ai", flags: ["number-needs-check"] },
        { id: "held-2", text: "שם", status: "draft", cv: "ai", flags: ["person-name:Someone"] },
      ],
      contradictions: [],
    }, null, 2),
  );
  write("philosopher", "a");
  write("philosopher", "b", { series: { slug: "jewish-philosophy", order: 3 } });
  write("philosopher", "leaky", {}, "ראו http://localhost:3000/x");
  write("philosopher", "live", { status: "published" });
  write("philosopher", "art", { type: "article" });
  vi.stubEnv("CONTENT_DIR", dir);
  vi.stubEnv("COVER_STAGING_DIR", staging);
  vi.stubEnv("COVER_PUBLIC_DIR", pub);
  vi.stubEnv("E2E_STUB", "1");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("ADMIN_GITHUB_ID", "1001");
  session.current = ADMIN;
});
afterEach(() => {
  vi.unstubAllEnvs();
  fs.rmSync(dir, { recursive: true, force: true });
});

type Fields = Record<string, string | string[]>;
function post(fields: Fields, headers: Record<string, string> = {}, csrf = makeCsrfToken(SECRET, ADMIN.user.uid)) {
  const form = new URLSearchParams();
  if (csrf) form.append("csrf", csrf);
  for (const [k, v] of Object.entries(fields)) for (const x of [v].flat()) form.append(k, x);
  return new Request("http://localhost/api/admin/cms/bulk/", {
    method: "POST",
    headers: { host: "localhost", origin: "http://localhost", "content-type": "application/x-www-form-urlencoded", ...headers },
    body: form.toString(),
  });
}
const bulk = async (fields: Fields, headers?: Record<string, string>, csrf?: string) => {
  const { POST } = await import("@/app/api/admin/cms/bulk/route");
  return POST(post(fields, headers, csrf));
};
const loc = (res: Response) => new URL(res.headers.get("location") ?? "", "http://localhost");

describe("POST /api/admin/cms/bulk: authorisation", () => {
  const ok = { collection: "philosopher-posts", action: "publish", id: "philosopher/a" };

  it("401 signed out, 403 for anyone but the allowlisted admin; nothing is written", async () => {
    session.current = null;
    expect((await bulk(ok)).status).toBe(401);
    session.current = OTHER;
    expect((await bulk(ok, {}, makeCsrfToken(SECRET, OTHER.user.uid))).status).toBe(403);
    expect(read("philosopher", "a").data.status).toBe("draft");
  });

  it("refuses a missing or wrong CSRF token, a foreign Origin and a cross-site fetch", async () => {
    expect((await bulk(ok, {}, "")).status).toBe(403);
    expect((await bulk(ok, {}, "f".repeat(64))).status).toBe(403);
    expect((await bulk(ok, { origin: "https://evil.example" })).status).toBe(403);
    expect((await bulk(ok, { "sec-fetch-site": "cross-site" })).status).toBe(403);
    expect(read("philosopher", "a").data.status).toBe("draft");
  });

  it("refuses an unknown form field (strict allowlist) and is local only", async () => {
    expect((await bulk({ ...ok, status: "published" })).status).toBe(400);
    vi.stubEnv("E2E_STUB", "");
    vi.stubEnv("NODE_ENV", "production");
    expect((await bulk(ok)).status).toBe(503);
    expect(read("philosopher", "a").data.status).toBe("draft");
  });

  it("refuses an action the collection does not offer, and ids from another collection", async () => {
    let res = await bulk({ collection: "tags", action: "publish", id: "x" });
    expect(loc(res).searchParams.get("error")).toBe("action-not-allowed");
    res = await bulk({ collection: "philosopher-posts", action: "publish", id: ["philosopher/a", "philosopher/art"] });
    expect(loc(res).searchParams.get("error")).toBe("unknown-id");
    res = await bulk({ collection: "philosopher-posts", action: "publish", id: ["philosopher/a", "philosopher/../../etc"] });
    expect(loc(res).searchParams.get("error")).toBe("unknown-id");
    expect(read("philosopher", "a").data.status).toBe("draft"); // one bad id: the whole batch is refused
  });
});

describe("POST /api/admin/cms/bulk: actions", () => {
  it("publish: status, cover promoted, pages revalidated; the safety gate holds a leaky item", async () => {
    stage("a");
    const res = await bulk({ collection: "philosopher-posts", action: "publish", id: ["philosopher/a", "philosopher/leaky", "philosopher/live"], return: "status=draft&sort=title&evil=1" });
    expect(res.status).toBe(303);
    const to = loc(res);
    expect(to.pathname).toBe("/admin/content/philosopher-posts/");
    expect(to.searchParams.get("status")).toBe("draft"); // the view's filters come back, through the allowlist
    expect(to.searchParams.get("evil")).toBeNull();
    expect(to.searchParams.get("res")).toContain("updated:1");
    expect(to.searchParams.get("res")).toContain("blocked-safety:1");
    expect(to.searchParams.get("res")).toContain("unchanged:1");
    expect(to.searchParams.get("stuck")).toBe("philosopher/leaky");
    expect(read("philosopher", "a").data.status).toBe("published");
    expect(read("philosopher", "a").data.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(read("philosopher", "a").content.trim()).toBe("גוף הטקסט.");
    expect(read("philosopher", "leaky").data.status).toBe("draft");
    expect(fs.readFileSync(path.join(pub, "a", "cover.webp"), "utf8")).toBe("webp");
    expect(revalidated.n).toBe(1);
  });

  it("publish: a blocked slug or series slug holds the item too", async () => {
    write("philosopher", "sc-12345", { status: "draft" });
    write("philosopher", "in-series", { status: "draft", series: { slug: "sc-12345", order: 1 } });
    const res = await bulk({ collection: "philosopher-posts", action: "publish", id: ["philosopher/sc-12345", "philosopher/in-series"] });
    expect(loc(res).searchParams.get("res")).toContain("blocked-safety:2");
    for (const slug of ["sc-12345", "in-series"]) expect(read("philosopher", slug).data.status).toBe("draft");
  });

  it("unpublish withdraws the public cover and keeps a private copy", async () => {
    fs.mkdirSync(path.join(pub, "live"), { recursive: true });
    fs.writeFileSync(path.join(pub, "live", "cover.webp"), "only");
    const { POST } = await import("@/app/api/admin/cms/bulk/route");
    const res = await POST(post({ collection: "philosopher-posts", action: "unpublish", id: "philosopher/live" }, { accept: "application/json" }));
    expect(await res.json()).toMatchObject({ ok: true, results: [{ id: "philosopher/live", outcome: "updated" }] });
    expect(read("philosopher", "live").data.status).toBe("draft");
    expect(fs.existsSync(path.join(pub, "live", "cover.webp"))).toBe(false);
    expect(fs.readFileSync(path.join(staging, "live", "cover.webp"), "utf8")).toBe("only");
  });

  it("trash moves the file out of content/items (no loader reads it) and withdraws its cover", async () => {
    fs.mkdirSync(path.join(pub, "live"), { recursive: true });
    fs.writeFileSync(path.join(pub, "live", "cover.webp"), "x");
    await bulk({ collection: "philosopher-posts", action: "trash", id: ["philosopher/live", "philosopher/a"] });
    expect(fs.existsSync(path.join(dir, "items", "philosopher", "live.md"))).toBe(false);
    expect(fs.existsSync(path.join(dir, "trash", "philosopher", "live.md"))).toBe(true);
    expect(fs.existsSync(path.join(pub, "live", "cover.webp"))).toBe(false);
    const { getItems } = await import("@/lib/items");
    expect(getItems({ includeDrafts: true }).map((i) => i.slug).sort()).toEqual(["art", "b", "leaky"]);
  });

  it("set category: only a label that allows the items' mode", async () => {
    let res = await bulk({ collection: "philosopher-posts", action: "setCategory", category: "dev-only", series: "jewish-philosophy", id: "philosopher/a" });
    expect(loc(res).searchParams.get("error")).toBe("label-mode");
    res = await bulk({ collection: "philosopher-posts", action: "setCategory", category: "nope", id: "philosopher/a" });
    expect(loc(res).searchParams.get("error")).toBe("unknown-label");
    expect(read("philosopher", "a").data.category).toBe("kabbalah");
    await bulk({ collection: "philosopher-posts", action: "setCategory", category: "bible-and-interpretation", series: "ignored", id: "philosopher/a" });
    expect(read("philosopher", "a").data.category).toBe("bible-and-interpretation");
  });

  it("set series: joins at the end of the series in its mode; empty takes the item out", async () => {
    let res = await bulk({ collection: "philosopher-posts", action: "setSeries", series: "yahadutechnologia", id: "philosopher/a" });
    expect(loc(res).searchParams.get("error")).toBe("label-mode");
    await bulk({ collection: "philosopher-posts", action: "setSeries", series: "jewish-philosophy", id: ["philosopher/a", "philosopher/leaky"] });
    expect(read("philosopher", "a").data.series).toEqual({ slug: "jewish-philosophy", order: 4 });
    expect(read("philosopher", "leaky").data.series).toEqual({ slug: "jewish-philosophy", order: 5 });
    res = await bulk({ collection: "philosopher-posts", action: "setSeries", series: "", id: "philosopher/b" });
    expect(loc(res).searchParams.get("res")).toBe("updated:1");
    expect(read("philosopher", "b").data.series).toBeUndefined();
  });
});

describe("POST /api/admin/cms/bulk: the CV collection (G25)", () => {
  const facts = () => JSON.parse(fs.readFileSync(path.join(dir, "cv-facts.json"), "utf8")).facts as Array<{ id: string; status: string }>;
  const status = (id: string) => facts().find((f) => f.id === id)!.status;

  it("bulk publish holds every flagged fact; one checked fact is published alone", async () => {
    const res = await bulk({ collection: "cv", action: "publish", id: ["ok-1", "held-1", "held-2"] });
    expect(loc(res).searchParams.get("res")).toBe("updated:1,held-flags:2");
    expect([status("ok-1"), status("held-1"), status("held-2")]).toEqual(["published", "draft", "draft"]);
    // "checked" never applies to a batch
    await bulk({ collection: "cv", action: "publish", id: ["held-1", "held-2"], checked: "1" });
    expect(status("held-1")).toBe("draft");
    await bulk({ collection: "cv", action: "publish", id: "held-1", checked: "1" });
    expect(status("held-1")).toBe("published");
    const raw = JSON.parse(fs.readFileSync(path.join(dir, "cv-facts.json"), "utf8"));
    expect(raw.note).toBe("n"); // the rest of the file is kept
    expect(raw.contradictions).toEqual([]);
  });

  it("the CV offers no trash or label actions", async () => {
    const res = await bulk({ collection: "cv", action: "trash", id: "ok-1" });
    expect(loc(res).searchParams.get("error")).toBe("action-not-allowed");
  });
});

describe("GET /api/admin/cms/list", () => {
  it("is admin-only and returns one page without the search haystack", async () => {
    const { GET } = await import("@/app/api/admin/cms/list/route");
    session.current = null;
    expect((await GET(new Request("http://localhost/api/admin/cms/list/?collection=philosopher-posts"))).status).toBe(401);
    session.current = ADMIN;
    const res = await GET(new Request("http://localhost/api/admin/cms/list/?collection=philosopher-posts&status=draft&sort=title&dir=asc&limit=25"));
    expect(res.headers.get("cache-control")).toContain("no-store");
    const body = await res.json();
    expect(body.rows.map((r: { id: string }) => r.id)).toEqual(["philosopher/a", "philosopher/b", "philosopher/leaky"].sort((x, y) => x.localeCompare(y)));
    expect(body.rows[0].text).toBeUndefined();
    expect((await GET(new Request("http://localhost/api/admin/cms/list/?collection=item"))).status).toBe(404);
  });
});
