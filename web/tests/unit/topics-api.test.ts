import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeCsrfToken } from "../../src/lib/csrf";
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

// E1: the admin topics API. authorize -> csrf -> validate -> mutate, on a temp copy of content/topics.yaml.
const session = vi.hoisted(() => ({ current: null as null | { user: { uid: string; githubId?: string; name?: string | null } } }));
vi.mock("@/lib/session", () => ({ getSession: async () => session.current }));

const ADMIN = { user: { uid: "stub:1001", githubId: "1001", name: "Yotam" } };
const OTHER = { user: { uid: "stub:2002", githubId: "2002", name: "Someone" } };
const SECRET = "e2e-stub-secret-not-for-production";
let dir: string;

beforeEach(() => {
  vi.resetModules();
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "topics-"));
  fs.copyFileSync(path.join(process.cwd(), "content", "topics.yaml"), path.join(dir, "topics.yaml"));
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

function req(method: string, url: string, body?: unknown, headers: Record<string, string> = {}) {
  return new Request(`http://localhost${url}`, {
    method,
    headers: {
      host: "localhost",
      origin: "http://localhost",
      "content-type": "application/json",
      "x-csrf-token": makeCsrfToken(SECRET, ADMIN.user.uid),
      ...headers,
    },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
}
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const file = () => fs.readFileSync(path.join(dir, "topics.yaml"), "utf8");
const routes = async () => ({ list: await import("@/app/api/admin/topics/route"), one: await import("@/app/api/admin/topics/[id]/route") });

describe("auth", () => {
  it("signed out → 401, not the admin → 403, not configured → 503, on every method; the file is untouched", async () => {
    const before = file();
    for (const [who, status] of [[null, 401], [OTHER, 403]] as const) {
      session.current = who;
      const { list, one } = await routes();
      expect((await list.GET()).status).toBe(status);
      expect((await list.POST(req("POST", "/api/admin/topics/", { topic: "x", mode: "developer" }))).status).toBe(status);
      expect((await one.PATCH(req("PATCH", "/api/admin/topics/gap-kabbalah/", { action: "status", status: "accepted" }), ctx("gap-kabbalah"))).status).toBe(status);
    }
    vi.stubEnv("ADMIN_GITHUB_ID", "");
    vi.resetModules();
    const { list } = await routes();
    expect((await list.GET()).status).toBe(503);
    expect(file()).toBe(before);
  });

  it("refuses a missing or wrong CSRF token and a cross-site origin with 403", async () => {
    const { list, one } = await routes();
    const body = { topic: "x", mode: "developer" };
    expect((await list.POST(req("POST", "/api/admin/topics/", body, { "x-csrf-token": "" }))).status).toBe(403);
    expect((await list.POST(req("POST", "/api/admin/topics/", body, { "x-csrf-token": makeCsrfToken(SECRET, OTHER.user.uid) }))).status).toBe(403);
    expect((await one.PATCH(req("PATCH", "/x/", { action: "move", direction: "up" }, { origin: "https://evil.example" }), ctx("gap-kabbalah"))).status).toBe(403);
  });

  it("unimplemented methods answer 405 only after the guard", async () => {
    const { list } = await routes();
    expect((await list.DELETE()).status).toBe(405);
    session.current = null;
    expect((await list.DELETE()).status).toBe(401);
  });
});

describe("writes", () => {
  it("lists the backlog", async () => {
    const { list } = await routes();
    const res = await list.GET();
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.writable).toBe(true);
    expect(data.topics.map((t: { id: string }) => t.id)).toContain("gap-kabbalah");
  });

  it("POST adds a proposal last in its mode; a client cannot set status or priority", async () => {
    const { list } = await routes();
    const res = await list.POST(req("POST", "/api/admin/topics/", { topic: "נושא חדש", mode: "philosopher", angle: "זווית", sources: ["ref"] }));
    expect(res.status).toBe(201);
    const { topic } = await res.json();
    expect(topic).toMatchObject({ topic: "נושא חדש", mode: "philosopher", status: "proposed", priority: 3 });
    expect(file()).toContain("נושא חדש");
    expect((await list.POST(req("POST", "/api/admin/topics/", { topic: "x", mode: "developer", status: "accepted" }))).status).toBe(400);
    expect((await list.POST(req("POST", "/api/admin/topics/", { topic: "", mode: "developer" }))).status).toBe(400);
    expect((await list.POST(req("POST", "/api/admin/topics/", "{not json"))).status).toBe(400);
  });

  it("PATCH accepts, then refuses an illegal move with 409, and 404s an unknown id", async () => {
    const { one } = await routes();
    const ok = await one.PATCH(req("PATCH", "/x/", { action: "status", status: "accepted" }), ctx("gap-kabbalah"));
    expect(ok.status).toBe(200);
    expect((await ok.json()).topic.status).toBe("accepted");
    const bad = await one.PATCH(req("PATCH", "/x/", { action: "status", status: "proposed" }), ctx("gap-kabbalah"));
    expect(bad.status).toBe(409);
    expect((await one.PATCH(req("PATCH", "/x/", { action: "status", status: "accepted" }), ctx("nope"))).status).toBe(404);
    expect((await one.PATCH(req("PATCH", "/x/", { action: "status", status: "accepted" }), ctx("../etc"))).status).toBe(404);
    const { parseTopics } = await import("@/lib/topics/store");
    expect(parseTopics(file()).topics.find((t) => t.id === "gap-kabbalah")!.status).toBe("accepted");
  });

  it("PATCH move reorders within the mode; edit changes text fields", async () => {
    const { one } = await routes();
    expect((await one.PATCH(req("PATCH", "/x/", { action: "move", direction: "up" }), ctx("gap-second-temple-judaism"))).status).toBe(200);
    const edit = await one.PATCH(req("PATCH", "/x/", { action: "edit", angle: "זווית חדשה" }), ctx("gap-kabbalah"));
    expect(edit.status).toBe(200);
    const { parseTopics } = await import("@/lib/topics/store");
    const { byPriority } = await import("@/lib/topics/schema");
    const topics = parseTopics(file()).topics;
    expect(byPriority(topics, "philosopher").map((t) => t.id)).toEqual(["gap-second-temple-judaism", "gap-kabbalah"]);
    expect(topics.find((t) => t.id === "gap-kabbalah")!.angle).toBe("זווית חדשה");
  });

  it("concurrent writes do not lose an update", async () => {
    const { list } = await routes();
    await Promise.all(
      ["א", "ב", "ג", "ד"].map((n) => list.POST(req("POST", "/api/admin/topics/", { topic: `מקביל ${n}`, mode: "together" }))),
    );
    const { parseTopics } = await import("@/lib/topics/store");
    const together = parseTopics(file()).topics.filter((t) => t.mode === "together");
    expect(together).toHaveLength(5);
    expect(together.map((t) => t.priority).sort()).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("safety gate", () => {
  it("a password, key or private address in a topic is refused with 422 on create and edit; the file is untouched", async () => {
    const before = file();
    const { list, one } = await routes();
    const add = await list.POST(req("POST", "/api/admin/topics/", { topic: "רעיון", mode: "developer", sources: ["password: hunter2"] }));
    expect(add.status).toBe(422);
    expect(await add.json()).toEqual({ error: "safety" });
    const edit = await one.PATCH(req("PATCH", "/api/admin/topics/gap-kabbalah/", { action: "edit", angle: "שרת 10.1.2.3" }), ctx("gap-kabbalah"));
    expect(edit.status).toBe(422);
    expect(file()).toBe(before);
  });
});
