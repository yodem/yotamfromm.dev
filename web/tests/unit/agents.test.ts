// r6 G28: every agent fetch and every export is counted server-side, with the user-agent family, a hashed visitor
// with a daily salt, and no raw IP or user agent in any row.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
vi.setConfig({ testTimeout: 240_000, hookTimeout: 240_000 }); // PGlite cold starts are slow on a loaded server

import { classifyUserAgent } from "@/lib/agents/ua";

const g = globalThis as unknown as { __exportStore?: unknown };
const IP = "203.0.113.7";
const BROWSER = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const CLAUDE = "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)";

let tmp: string;
const prev = process.env.CONTENT_DIR;
beforeAll(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "agents-"));
  const f = path.join(tmp, "items", "together", "pub-post.md");
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(
    f,
    `---\nmode: "together"\ntype: "post"\ntitle: "פוסט"\ncategory: "c"\nlang: "he"\nstatus: "published"\npublishedAt: "2026-10-01"\n---\nגוף`,
  );
  process.env.CONTENT_DIR = tmp;
});
afterAll(() => {
  process.env.CONTENT_DIR = prev;
  fs.rmSync(tmp, { recursive: true, force: true });
});
beforeEach(() => {
  vi.resetModules();
  delete g.__exportStore;
  vi.stubEnv("E2E_STUB", "1");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("DATABASE_URL", "");
  vi.stubEnv("PREVIEW_DRAFTS", "");
});
afterEach(() => vi.unstubAllEnvs());

function req(url: string, init: { ua?: string; method?: string; origin?: string | null; body?: unknown; type?: string } = {}) {
  const headers: Record<string, string> = { host: "localhost", "x-forwarded-for": `${IP}, 10.0.0.1`, "user-agent": init.ua ?? BROWSER };
  if (init.origin !== null && init.method === "POST") headers.origin = init.origin ?? "http://localhost";
  if (init.method === "POST") headers["content-type"] = init.type ?? "application/json";
  return new Request(`http://localhost${url}`, { method: init.method ?? "GET", headers, body: init.body ? JSON.stringify(init.body) : undefined });
}

async function allRows() {
  const { getExportStore } = await import("@/lib/views/exports");
  const store = (await getExportStore())!;
  return store.rows("2000-01-01");
}

describe("user-agent family", () => {
  it("agents first (even those the view counter calls bots), then bots, then browsers", () => {
    expect(classifyUserAgent(CLAUDE)).toEqual({ family: "agent", agent: "ClaudeBot" });
    expect(classifyUserAgent("Mozilla/5.0 (compatible; GPTBot/1.2; +https://openai.com/gptbot)")).toEqual({ family: "agent", agent: "GPTBot" });
    expect(classifyUserAgent("Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0").agent).toBe("ChatGPT-User");
    expect(classifyUserAgent("Claude-User/1.0").agent).toBe("Claude-User");
    expect(classifyUserAgent("curl/8.4.0")).toEqual({ family: "agent", agent: "curl" });
    expect(classifyUserAgent("python-requests/2.31")).toEqual({ family: "agent", agent: "python" });
    expect(classifyUserAgent("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)")).toEqual({ family: "bot", agent: "bot" });
    expect(classifyUserAgent("")).toEqual({ family: "bot", agent: "bot" });
    expect(classifyUserAgent(BROWSER)).toEqual({ family: "browser", agent: "browser" });
  });
});

describe("tracking rows", () => {
  it("llms.txt, a twin and an export are each counted with family and agent; no row holds the IP or the user agent", async () => {
    const { GET: llms } = await import("../../src/app/llms.txt/route");
    const { GET: md } = await import("../../src/app/api/md/[...path]/route");
    const { GET: exp } = await import("../../src/app/api/export/[format]/route");
    expect((await llms(req("/llms.txt", { ua: CLAUDE }))).status).toBe(200);
    expect((await llms(req("/llms.txt", { ua: CLAUDE }))).status).toBe(200); // same visitor: 2 hits, 1 visitor
    expect((await md(req("/together/posts/pub-post.md", { ua: "curl/8.4.0" }), { params: Promise.resolve({ path: ["together", "posts", "pub-post"] }) })).status).toBe(200);
    expect((await exp(req("/api/export/pdf/?path=/together/posts/pub-post/"), { params: Promise.resolve({ format: "pdf" }) })).status).toBe(200);

    const rows = await allRows();
    const byKind = Object.fromEntries(rows.map((r) => [r.kind, r]));
    expect(byKind.llms).toMatchObject({ path: "/llms.txt", family: "agent", agent: "ClaudeBot", hits: 2, visitors: 1 });
    expect(byKind.md).toMatchObject({ path: "/together/posts/pub-post/", family: "agent", agent: "curl", hits: 1, visitors: 1 });
    expect(byKind["export-pdf"]).toMatchObject({ path: "/together/posts/pub-post/", family: "browser", hits: 1 });
    const flat = JSON.stringify(rows);
    expect(flat).not.toContain(IP);
    expect(flat).not.toContain("Mozilla");
    expect(flat).not.toContain("curl/8.4.0");
  });

  it("the per-visitor table keeps only hashes (no raw IP, no user agent)", async () => {
    const { createExportStore } = await import("@/lib/views/exports");
    const { createPgliteClient } = await import("@/lib/comments/pglite");
    const { dayKey, ipKey, visitorKey } = await import("@/lib/views/visitor");
    const db = await createPgliteClient();
    const store = createExportStore(db);
    const day = dayKey();
    await store.record({ kind: "md", path: "/about/", family: "browser", agent: "browser", day, visitor: visitorKey(IP, BROWSER, "s", day), ip: ipKey(IP, "s", day) });
    const raw = [...(await db.query("SELECT * FROM agent_export_visitors")), ...(await db.query("SELECT * FROM agent_export_daily"))];
    expect(raw.length).toBe(2);
    const flat = JSON.stringify(raw);
    expect(flat).not.toContain(IP);
    expect(flat).not.toContain("Mozilla");
    for (const r of await db.query("SELECT visitor, ip FROM agent_export_visitors")) {
      expect(String(r.visitor)).toMatch(/^[0-9a-f]{32}$/);
      expect(String(r.ip)).toMatch(/^[0-9a-f]{32}$/);
    }
    // the rate limit: over the cap, nothing is written
    const res = await store.record(
      { kind: "md", path: "/privacy/", family: "browser", agent: "browser", day, visitor: "v2", ip: ipKey(IP, "s", day) },
      { max: 1, windowMs: 60_000 },
    );
    expect(res.counted).toBe(false);
  });

  it("nothing is counted (and the endpoints still answer) without a database", async () => {
    vi.stubEnv("E2E_STUB", "");
    const { GET: llms } = await import("../../src/app/llms.txt/route");
    const { recordHit } = await import("@/lib/agents/track");
    expect((await llms(req("/llms.txt"))).status).toBe(200);
    expect(await recordHit(req("/llms.txt"), "llms", "/llms.txt")).toBe(false);
  });
});

describe("POST /api/export/track/", () => {
  const post = async (body: unknown, opts: { origin?: string | null; type?: string } = {}) => {
    const { POST } = await import("../../src/app/api/export/track/route");
    return POST(req("/api/export/track/", { method: "POST", body, ...opts }));
  };

  it("counts the agents-line copy for a known page", async () => {
    const res = await post({ action: "agents", path: "/together/posts/pub-post/" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ counted: true });
    const rows = await allRows();
    expect(rows.find((r) => r.kind === "export-agents")).toMatchObject({ path: "/together/posts/pub-post/", hits: 1 });
  });

  it("refuses a foreign or missing Origin, a non-JSON body, an unknown action, extra keys and unknown pages", async () => {
    expect((await post({ action: "agents", path: "/about/" }, { origin: "https://evil.example" })).status).toBe(403);
    expect((await post({ action: "agents", path: "/about/" }, { origin: null })).status).toBe(403);
    expect((await post({ action: "agents", path: "/about/" }, { type: "text/plain" })).status).toBe(415);
    expect((await post({ action: "pdf", path: "/together/posts/pub-post/" })).status).toBe(400);
    expect((await post({ action: "agents", path: "/together/posts/pub-post/", ip: "1.2.3.4" })).status).toBe(400);
    expect((await post({ action: "agents", path: "/together/posts/nope/" })).status).toBe(404);
  });
});
