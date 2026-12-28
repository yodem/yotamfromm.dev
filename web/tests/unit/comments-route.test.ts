import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// PGlite (WASM Postgres) cold-starts slowly when many test files load it in parallel.
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });


// Route-level tests for POST /api/comments against the real PGlite store (the Neon stand-in).
vi.mock("@/lib/session", () => ({ getSession: async () => null }));
vi.mock("@/lib/items", () => ({
  getItem: (mode: string, slug: string) => ({ mode, slug, type: "post", comments: true }),
}));

// next/server's after() only works inside a request scope; capture its callbacks so the test can run them.
const afterTasks: Array<() => unknown> = [];
vi.mock("next/server", () => ({ after: (fn: () => unknown) => void afterTasks.push(fn) }));

const g = globalThis as unknown as { __commentStore?: unknown };

function post(ip = "203.0.113.7", body = "hello") {
  return new Request("http://localhost/api/comments", {
    method: "POST",
    headers: {
      host: "localhost",
      origin: "http://localhost",
      "content-type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify({ mode: "philosopher", slug: "ecclesiastes-two-are-better", name: "Reader One", body }),
  });
}

beforeEach(() => {
  vi.resetModules();
  delete g.__commentStore;
  vi.stubEnv("E2E_STUB", "1");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("RESEND_API_KEY", "");
  afterTasks.length = 0;
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("finding 1: rate-limit admission is atomic with the insert", () => {
  it("six concurrent open POSTs from one IP admit exactly three", async () => {
    const { POST } = await import("../../src/app/api/comments/route");
    const res = await Promise.all(Array.from({ length: 6 }, () => POST(post())));
    const statuses = res.map((r) => r.status).sort();
    expect(statuses.filter((s) => s === 201)).toHaveLength(3);
    expect(statuses.filter((s) => s === 429)).toHaveLength(3);
  });

  it("six concurrent POSTs from one IP across different users still admit exactly three", async () => {
    // The IP bucket is separate from the user bucket: vary the user per request via a fresh session mock.
    const { getCommentStore } = await import("../../src/lib/comments/store");
    const store = (await getCommentStore())!;
    const results = await Promise.all(
      Array.from({ length: 6 }, (_, i) =>
        store.addIfAllowed({ postSlug: "p", authorName: "n", authorId: `u${i}`, body: "b", ipHash: "same-ip" }, { max: 3, windowMs: 600_000 }),
      ),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(3);
  });
});

describe("finding 3: the notification never decides the comment response", () => {
  it("answers 201 right after the insert while Resend never responds, and the notification gives up quietly", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key_not_real");
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => {})));
    const { POST } = await import("../../src/app/api/comments/route");
    const res = await POST(post());
    expect(res.status).toBe(201); // returned although the mail call is still hanging
    const body = (await res.json()) as { comment: { body: string } };
    expect(body.comment.body).toBe("hello");

    vi.useFakeTimers();
    const settled = Promise.all(afterTasks.map((t) => t())).then(() => "done");
    await vi.advanceTimersByTimeAsync(5_100);
    await expect(settled).resolves.toBe("done"); // bounded: no hang, no throw
  });
});
