import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeCsrfToken } from "../../src/lib/csrf";

vi.mock("@/lib/session", () => ({
  getSession: async () => ({ user: { uid: "user-1", name: "Reader One" } }),
}));
vi.mock("@/lib/items", () => ({ getItem: (mode: string, slug: string) => ({ mode, slug, type: "post", comments: true }) }));

const SECRET = "e2e-stub-secret-not-for-production";
const get = () => new Request("http://localhost/api/comments?mode=philosopher&slug=ecclesiastes-two-are-better");
const post = () =>
  new Request("http://localhost/api/comments", {
    method: "POST",
    headers: {
      host: "localhost",
      origin: "http://localhost",
      "content-type": "application/json",
      "x-csrf-token": makeCsrfToken(SECRET, "user-1"),
    },
    body: JSON.stringify({ mode: "philosopher", slug: "ecclesiastes-two-are-better", name: "Reader One", body: "hi" }),
  });

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("E2E_STUB", "1");
  vi.stubEnv("VERCEL", "");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.doUnmock("@/lib/comments/store");
});

const boom = () => Promise.reject(new Error("db down"));
const throwingStore = {
  add: boom, addIfAllowed: boom, listVisible: boom, listRecent: boom, remove: boom, deleteOwn: boom, removedCount: boom, recentTimes: boom,
};

describe("finding 2: database unavailability is a 503, never a 500", () => {
  for (const [name, getStore] of [
    ["a store whose queries throw", async () => throwingStore],
    ["a store that cannot even be created", () => Promise.reject(new Error("import failed"))],
  ] as const) {
    it(`GET answers 503 {error:"unavailable"} for ${name}`, async () => {
      vi.doMock("@/lib/comments/store", () => ({ getCommentStore: getStore }));
      const { GET } = await import("../../src/app/api/comments/route");
      const res = await GET(get());
      expect(res.status).toBe(503);
      expect(await res.json()).toEqual({ error: "unavailable" });
    });
    it(`POST answers 503 {error:"unavailable"} for ${name}`, async () => {
      vi.doMock("@/lib/comments/store", () => ({ getCommentStore: getStore }));
      const { POST } = await import("../../src/app/api/comments/route");
      const res = await POST(post());
      expect(res.status).toBe(503);
      expect(await res.json()).toEqual({ error: "unavailable" });
    });
  }

  it("DELETE own comment answers 503 when the store throws", async () => {
    vi.doMock("@/lib/comments/store", () => ({ getCommentStore: async () => throwingStore }));
    const { DELETE } = await import("../../src/app/api/comments/[id]/route");
    const req = new Request("http://localhost/api/comments/1", {
      method: "DELETE",
      headers: { host: "localhost", origin: "http://localhost", "x-csrf-token": makeCsrfToken(SECRET, "user-1") },
    });
    const res = await DELETE(req, { params: Promise.resolve({ id: "1" }) });
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "unavailable" });
  });
});
