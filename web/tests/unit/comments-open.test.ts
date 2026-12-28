import { afterEach, beforeEach, describe, expect, it as vitestIt, vi } from "vitest";
import { makeCsrfToken } from "../../src/lib/csrf";
// PGlite (WASM Postgres) cold-starts slowly when many test files load it in parallel.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

// v3 open comments: POST/GET /api/comments/ keyed by mode + slug, against the real PGlite store.
const session = vi.hoisted(() => ({ current: null as null | { user: { uid: string; name?: string | null } } }));
vi.mock("@/lib/session", () => ({ getSession: async () => session.current }));

// Commentable items: philosopher and together posts and articles. A developer post and a no-comments post are not.
vi.mock("@/lib/items", () => ({
  getItem: (mode: string, slug: string) => {
    const known: Record<string, { type: string; comments: boolean }> = {
      "philosopher/two-are-better": { type: "post", comments: true },
      "philosopher/on-time": { type: "article", comments: true },
      "together/two-are-better": { type: "post", comments: true },
      "together/closed": { type: "post", comments: false },
      "developer/a-project": { type: "post", comments: true },
    };
    const hit = known[`${mode}/${slug}`];
    return hit ? { mode, slug, ...hit } : undefined;
  },
}));

const afterTasks: Array<() => unknown> = [];
vi.mock("next/server", () => ({ after: (fn: () => unknown) => void afterTasks.push(fn) }));

const SECRET = "e2e-stub-secret-not-for-production";
const g = globalThis as unknown as { __commentStore?: unknown };

type Body = Record<string, unknown>;
function post(body: Body, opts: { ip?: string; headers?: Record<string, string> } = {}) {
  return new Request("http://localhost/api/comments/", {
    method: "POST",
    headers: {
      host: "localhost",
      origin: "http://localhost",
      "content-type": "application/json",
      "x-forwarded-for": opts.ip ?? "203.0.113.7",
      ...opts.headers,
    },
    body: JSON.stringify(body),
  });
}
const get = (mode: string, slug: string) => new Request(`http://localhost/api/comments/?mode=${mode}&slug=${slug}`);
const base = { mode: "philosopher", slug: "two-are-better", name: "דנה", body: "תגובה" };

// R8 (2026-10-23): Vitest does not stop a test it timed out. That test's remaining requests used to run against the
// NEXT test's fresh globalThis store, mail outbox and rate-limit map, and failed it with a misleading count (6 mails
// where the cap is 3; 2 comments where 1 was stored). Each test body is tracked here, and the next test's setup
// first waits for it to settle, so a timeout is reported as the timeout it is and never leaks into another test.
let lastBody: Promise<unknown> = Promise.resolve();
function it(name: string, fn: () => Promise<void>) {
  vitestIt(name, () => {
    const body = fn();
    lastBody = body.catch(() => {});
    return body;
  });
}

beforeEach(async () => {
  await lastBody;
  vi.resetModules();
  delete g.__commentStore;
  vi.stubEnv("E2E_STUB", "1");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("COMMENTS_SSO_ONLY", "");
  session.current = null;
  afterTasks.length = 0;
});
afterEach(async () => {
  await lastBody; // clean up only once the body (even a timed-out one) has stopped
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function routes() {
  return import("../../src/app/api/comments/route");
}

describe("open comments (no sign-in, the default)", () => {
  it("anyone posts with a display name and the comment appears immediately", async () => {
    const { POST, GET } = await routes();
    const res = await POST(post(base));
    expect(res.status).toBe(201);
    const list = (await (await GET(get("philosopher", "two-are-better"))).json()) as { comments: { authorName: string; body: string }[] };
    expect(list.comments.map((c) => [c.authorName, c.body])).toEqual([["דנה", "תגובה"]]);
  });

  it("comments are keyed by mode + slug: philosopher/x is not together/x", async () => {
    const { POST, GET } = await routes();
    expect((await POST(post(base))).status).toBe(201);
    expect((await POST(post({ ...base, mode: "together", body: "בין" }))).status).toBe(201);
    const phil = (await (await GET(get("philosopher", "two-are-better"))).json()) as { comments: { body: string }[] };
    const together = (await (await GET(get("together", "two-are-better"))).json()) as { comments: { body: string }[] };
    expect(phil.comments.map((c) => c.body)).toEqual(["תגובה"]);
    expect(together.comments.map((c) => c.body)).toEqual(["בין"]);
  });

  it("articles take comments; developer items, closed items and unknown slugs do not", async () => {
    const { POST, GET } = await routes();
    expect((await POST(post({ ...base, slug: "on-time" }))).status).toBe(201);
    expect((await POST(post({ ...base, mode: "developer", slug: "a-project" }))).status).toBe(404);
    expect((await POST(post({ ...base, mode: "together", slug: "closed" }))).status).toBe(404);
    expect((await POST(post({ ...base, slug: "nope" }))).status).toBe(404);
    expect((await GET(get("developer", "a-project"))).status).toBe(404);
    expect((await GET(get("philosopher", "../etc"))).status).toBe(404);
  });

  it("a display name is required, with a Hebrew message saying how to fix it", async () => {
    const { POST } = await routes();
    const res = await POST(post({ ...base, name: "   " }));
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string; message: string };
    expect(body.error).toBe("name_required");
    expect(body.message).toMatch(/[֐-׿]/);
  });

  it("refuses a cross-origin post and a non-JSON post", async () => {
    const { POST } = await routes();
    expect((await POST(post(base, { headers: { origin: "https://evil.example" } }))).status).toBe(403);
    expect((await POST(post(base, { headers: { "content-type": "text/plain" } }))).status).toBe(415);
  });
});

describe("spam defences", () => {
  it("a burst from one IP → 429 after 3, whatever names are used", async () => {
    const { POST } = await routes();
    const res = await Promise.all(Array.from({ length: 6 }, (_, i) => POST(post({ ...base, name: `שם ${i}` }))));
    const statuses = res.map((r) => r.status).sort();
    expect(statuses.filter((s) => s === 201)).toHaveLength(3);
    expect(statuses.filter((s) => s === 429)).toHaveLength(3);
    const limited = res.find((r) => r.status === 429)!;
    expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
    // another IP is not affected
    expect((await POST(post(base, { ip: "198.51.100.1" }))).status).toBe(201);
  });

  it("a third link → rejected with a clear Hebrew error", async () => {
    const { POST, GET } = await routes();
    expect((await POST(post({ ...base, body: "https://a.example ו-https://b.example" }))).status).toBe(201);
    const res = await POST(post({ ...base, body: "https://a.example https://b.example www.c.example" }, { ip: "198.51.100.2" }));
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string; message: string };
    expect(body.error).toBe("too_many_links");
    expect(body.message).toMatch(/2 קישורים/);
    expect(body.message).toMatch(/\..+\./); // what is wrong, then how to fix it
    const list = (await (await GET(get("philosopher", "two-are-better"))).json()) as { comments: { body: string }[] };
    expect(list.comments.map((c) => c.body)).toEqual(["https://a.example ו-https://b.example"]);
  });

  it("honeypot filled → silently dropped: a success answer and nothing stored", async () => {
    const { POST, GET } = await routes();
    const res = await POST(post({ ...base, body: "buy now", website: "http://spam.example" }));
    expect(res.status).toBe(201);
    const list = (await (await GET(get("philosopher", "two-are-better"))).json()) as { comments: unknown[] };
    expect(list.comments).toEqual([]);
    const { getCommentStore } = await import("../../src/lib/comments/store");
    expect(await (await getCommentStore())!.listRecent(10)).toEqual([]);
    expect(afterTasks).toHaveLength(0); // no notification for a dropped bot either
  });
});

describe("privacy: the optional email is stored but never returned", () => {
  it("email never appears in the POST or GET output", async () => {
    const { POST, GET } = await routes();
    const res = await POST(post({ ...base, email: "Dana@Example.com" }));
    expect(res.status).toBe(201);
    const created = await res.text();
    expect(created.toLowerCase()).not.toContain("dana@example.com");
    expect(created).not.toMatch(/email/i);
    const listed = await (await GET(get("philosopher", "two-are-better"))).text();
    expect(listed.toLowerCase()).not.toContain("dana@example.com");
    expect(listed).not.toMatch(/email/i);
    expect(listed).toContain("דנה");
  });

  it("an invalid email is refused with a Hebrew hint; an empty one is fine", async () => {
    const { POST } = await routes();
    const bad = await POST(post({ ...base, email: "not-an-address" }));
    expect(bad.status).toBe(400);
    expect(((await bad.json()) as { error: string }).error).toBe("invalid_email");
    expect((await POST(post({ ...base, email: "" }))).status).toBe(201);
  });

  it("the client cannot set author id, status or id", async () => {
    const { POST } = await routes();
    expect((await POST(post({ ...base, authorId: "github:1" }))).status).toBe(400);
    expect((await POST(post({ ...base, status: "removed" }))).status).toBe(400);
  });
});

describe("Hebrew round-trip", () => {
  it("niqqud, dagesh, shin dot and final letters are stored and returned byte-for-byte", async () => {
    // בְּרֵאשִׁית with a dagesh + vowel on bet, a shin dot, then every final letter.
    const text = "בְּרֵאשִׁית בָּרָא אֱלֹהִים — ךםןףץ\nשׁוּרָה שְׁנִיָּה";
    const name = "יוֹסֵף הַכֹּהֵן";
    const { POST, GET } = await routes();
    const res = await POST(post({ ...base, name, body: text }));
    expect(res.status).toBe(201);
    const created = (await res.json()) as { comment: { body: string; authorName: string } };
    expect(created.comment.body).toBe(text);
    expect(created.comment.authorName).toBe(name);
    const list = (await (await GET(get("philosopher", "two-are-better"))).json()) as { comments: { body: string; authorName: string }[] };
    expect(list.comments[0].body).toBe(text);
    expect(list.comments[0].authorName).toBe(name);
  });

  it("bidi override characters are stripped from the display name (no spoofing)", async () => {
    const { POST } = await routes();
    const res = await POST(post({ ...base, name: "‮דנה‬" }));
    expect(((await res.json()) as { comment: { authorName: string } }).comment.authorName).toBe("דנה");
  });
});

describe("SSO-only switch (COMMENTS_SSO_ONLY)", () => {
  it("is off by default: GET says ssoOnly false and a post without a session succeeds", async () => {
    const { POST, GET } = await routes();
    const info = (await (await GET(get("philosopher", "two-are-better"))).json()) as { ssoOnly: boolean };
    expect(info.ssoOnly).toBe(false);
    expect((await POST(post(base))).status).toBe(201);
  });

  it("on → 401 without a session", async () => {
    vi.stubEnv("COMMENTS_SSO_ONLY", "1");
    const { POST, GET } = await routes();
    const info = (await (await GET(get("philosopher", "two-are-better"))).json()) as { ssoOnly: boolean };
    expect(info.ssoOnly).toBe(true);
    const res = await POST(post(base));
    expect(res.status).toBe(401);
    expect(((await res.json()) as { message: string }).message).toMatch(/[֐-׿]/);
  });

  it("on → a signed-in reader with a CSRF token posts under the session's identity", async () => {
    vi.stubEnv("COMMENTS_SSO_ONLY", "1");
    session.current = { user: { uid: "google:42", name: "קורא מחובר" } };
    const { POST } = await routes();
    expect((await POST(post({ mode: "philosopher", slug: "two-are-better", body: "שלום" }))).status).toBe(403); // no CSRF token
    const res = await POST(
      post({ mode: "philosopher", slug: "two-are-better", name: "יותם", body: "שלום" }, { headers: { "x-csrf-token": makeCsrfToken(SECRET, "google:42") } }),
    );
    expect(res.status).toBe(201);
    const body = (await res.json()) as { comment: { authorName: string; mine: boolean } };
    expect(body.comment.authorName).toBe("קורא מחובר"); // the body's name is ignored: no impersonation
    expect(body.comment.mine).toBe(true);
  });
});

describe("content errors", () => {
  it("a malformed content file (getItem throws) is a 503 on GET and POST, never a 500", async () => {
    vi.doMock("@/lib/items", () => ({
      getItem: () => {
        throw new Error("items/philosopher/bad.md: invalid frontmatter");
      },
    }));
    const { POST, GET } = await routes();
    expect((await GET(get("philosopher", "two-are-better"))).status).toBe(503);
    expect((await POST(post(base))).status).toBe(503);
    vi.doUnmock("@/lib/items");
  });
});
