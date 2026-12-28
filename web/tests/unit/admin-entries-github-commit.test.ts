// Route level, GitHub store: a publish-with-extras save from /api/admin/entries makes exactly ONE commit (one ref move)
// and the response carries { commit: { sha, url } }; a branch that keeps moving gives { error: "conflict" } 409 and
// never leaks the token or an upstream message.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeCsrfToken } from "../../src/lib/csrf";
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

const session = vi.hoisted(() => ({ current: null as null | { user: { uid: string; githubId?: string; name?: string | null } } }));
vi.mock("@/lib/session", () => ({ getSession: async () => session.current }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const TOKEN = "ghp_FAKE_TOKEN_do_not_leak_123";
const SECRET = "route-test-secret";
const SHA = "c".repeat(40);
let dir: string;
let requests: Array<{ method: string; url: string; body?: string }>;

function stubGitHub(refStatus: number) {
  const j = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "content-type": "application/json" } });
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    requests.push({ method: init.method ?? "GET", url, body: init.body as string | undefined });
    if (url.includes("/contents/")) return new Response("{}", { status: 404 });
    if (url.endsWith("/git/ref/heads/main")) return j({ object: { sha: "h" } });
    if (url.endsWith("/git/commits/h")) return j({ tree: { sha: "t" } });
    if (url.endsWith("/git/blobs")) return j({ sha: "b" }, 201);
    if (url.endsWith("/git/trees")) return j({ sha: "t2" }, 201);
    if (url.endsWith("/git/commits")) return j({ sha: SHA }, 201);
    if (url.endsWith("/git/refs/heads/main")) return j({ message: "upstream detail" }, refStatus);
    if (url.includes("/compare/")) return j({ status: "ahead", files: [] }); // the branch moved, but not on a file this save touches
    return j({}, 404);
  });
}

beforeEach(() => {
  vi.resetModules();
  requests = [];
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "entries-gh-"));
  fs.mkdirSync(path.join(dir, "content", "items", "philosopher"), { recursive: true });
  vi.stubEnv("CONTENT_DIR", path.join(dir, "content"));
  vi.stubEnv("E2E_STUB", "");
  vi.stubEnv("VERCEL", "1");
  vi.stubEnv("CONTENT_GITHUB_TOKEN", TOKEN);
  vi.stubEnv("CONTENT_GITHUB_REPO", "yodem/yotam-site");
  vi.stubEnv("ADMIN_GITHUB_ID", "1001");
  vi.stubEnv("AUTH_SECRET", SECRET);
  vi.stubEnv("AUTH_GITHUB_ID", "x");
  vi.stubEnv("AUTH_GITHUB_SECRET", "y");
  session.current = { user: { uid: "gh:1001", githubId: "1001", name: "Yotam" } };
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  fs.rmSync(dir, { recursive: true, force: true });
});

async function save() {
  const { newDraft } = await import("@/lib/cms/editor/templates");
  const { POST } = await import("@/app/api/admin/entries/route");
  const draft = { ...newDraft("philosopher", "post", "2026-10-25"), slug: "live-edit", title: "עריכה חיה", category: "פילוסופיה", status: "published", sourceNote: "הערה" };
  const { appSecret } = await import("@/lib/config");
  const csrf = makeCsrfToken(appSecret()!, "gh:1001");
  const req = new Request("http://site.test/api/admin/entries/", {
    method: "POST",
    headers: { host: "site.test", origin: "http://site.test", "content-type": "application/json" },
    body: JSON.stringify({ csrf, intent: "create", collection: "philosopher-posts", draft, version: "absent" }), // a new entry's form
  });
  return POST(req);
}

describe("POST /api/admin/entries on Vercel with the GitHub store", () => {
  it("a publish with a source note is ONE commit and the response carries it", async () => {
    stubGitHub(200);
    const res = await save();
    const text = await res.text();
    expect(res.status, text).toBe(200);
    expect(JSON.parse(text)).toMatchObject({ ok: true, status: "published", commit: { sha: SHA, url: `https://github.com/yodem/yotam-site/commit/${SHA}` } });
    expect(requests.filter((r) => r.method === "PATCH")).toHaveLength(1);
    expect(requests.filter((r) => r.method === "POST" && r.url.endsWith("/git/commits"))).toHaveLength(1);
    const msg = JSON.parse(requests.find((r) => r.url.endsWith("/git/commits") && r.method === "POST")!.body!).message;
    expect(msg).toBe("content(admin): create philosopher/live-edit");
    expect(text).not.toContain(TOKEN);
  });

  it("a branch that keeps moving is a 409 conflict with no message", async () => {
    stubGitHub(422);
    const res = await save();
    const text = await res.text();
    expect(res.status).toBe(409);
    expect(JSON.parse(text)).toEqual({ error: "conflict" });
    expect(text).not.toContain(TOKEN);
    expect(text).not.toContain("upstream");
  });

  it("an upstream failure is a 500 write error with no message", async () => {
    stubGitHub(500);
    const res = await save();
    const text = await res.text();
    expect(res.status).toBe(500);
    expect(JSON.parse(text)).toEqual({ error: "write" });
  });
});
