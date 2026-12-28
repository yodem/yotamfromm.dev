import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { makeCsrfToken } from "../../src/lib/csrf";
vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

// Comments moderation: newest first, one soft delete at a time with an audit trail (who, when, why). No bulk delete.
const session = vi.hoisted(() => ({ current: null as null | { user: { uid: string; githubId?: string; name?: string | null } } }));
vi.mock("@/lib/session", () => ({ getSession: async () => session.current }));

const ADMIN = { user: { uid: "stub:1001", githubId: "1001", name: "Yotam" } };
const SECRET = "e2e-stub-secret-not-for-production";
const g = globalThis as unknown as { __commentStore?: unknown };

beforeEach(() => {
  vi.resetModules();
  delete g.__commentStore;
  vi.stubEnv("E2E_STUB", "1");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("ADMIN_GITHUB_ID", "1001");
  vi.stubEnv("DATABASE_URL", "");
  session.current = ADMIN;
});
afterEach(() => {
  vi.unstubAllEnvs();
});

async function seed() {
  const { getCommentStore } = await import("@/lib/comments/store");
  const store = (await getCommentStore())!;
  const first = await store.add({ mode: "philosopher", postSlug: "on-time", authorName: "דנה", authorId: "anon:a", body: "ראשונה", ipHash: "h1", authorEmail: "dana@example.com" });
  await new Promise((r) => setTimeout(r, 5));
  const second = await store.add({ mode: "together", postSlug: "two", authorName: "רון", authorId: "anon:b", body: "שנייה", ipHash: "h2" });
  return { store, first, second };
}

function del(id: number | string, body: unknown, headers: Record<string, string> = {}) {
  return new Request(`http://localhost/api/admin/comments/${id}/`, {
    method: "DELETE",
    headers: {
      host: "localhost",
      origin: "http://localhost",
      "content-type": "application/json",
      "x-csrf-token": makeCsrfToken(SECRET, ADMIN.user.uid),
      ...headers,
    },
    body: JSON.stringify(body),
  });
}
const ctx = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) });

describe("DELETE /api/admin/comments/<id>", () => {
  it("soft-deletes one comment and records who removed it, when and why", async () => {
    const { store, first, second } = await seed();
    const { DELETE } = await import("@/app/api/admin/comments/[id]/route");
    const res = await DELETE(del(first.id, { reason: "ספאם" }), ctx(first.id));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ removed: true });

    const rows = await store.listRecent(10);
    const removed = rows.find((c) => c.id === first.id)!;
    expect(removed.status).toBe("removed");
    expect(removed.removedReason).toBe("ספאם");
    expect(removed.removedBy).toBe(ADMIN.user.uid);
    expect(Date.parse(removed.removedAt ?? "")).toBeGreaterThan(Date.now() - 60_000);
    expect(rows.find((c) => c.id === second.id)!.status).toBe("visible"); // only that one
    expect(await store.listVisible("philosopher", "on-time")).toEqual([]); // gone from the public list
    expect(rows).toHaveLength(2); // a soft delete: the row and its audit stay
  });

  it("a second delete of the same comment is 404, and nothing changes", async () => {
    const { store, first } = await seed();
    const { DELETE } = await import("@/app/api/admin/comments/[id]/route");
    expect((await DELETE(del(first.id, { reason: "x" }), ctx(first.id))).status).toBe(200);
    expect((await DELETE(del(first.id, { reason: "y" }), ctx(first.id))).status).toBe(404);
    expect((await store.listRecent(10)).find((c) => c.id === first.id)!.removedReason).toBe("x");
  });

  it("refuses a missing reason, a missing CSRF token, a cross-site origin and a non-numeric id", async () => {
    const { store, first } = await seed();
    const { DELETE } = await import("@/app/api/admin/comments/[id]/route");
    expect((await DELETE(del(first.id, {}), ctx(first.id))).status).toBe(400);
    expect((await DELETE(del(first.id, { reason: "x" }, { "x-csrf-token": "" }), ctx(first.id))).status).toBe(403);
    expect((await DELETE(del(first.id, { reason: "x" }, { origin: "https://evil.example" }), ctx(first.id))).status).toBe(403);
    expect((await DELETE(del("1,2", { reason: "x" }), ctx("1,2"))).status).toBe(404); // one id only: no bulk
    expect((await store.listRecent(10)).every((c) => c.status === "visible")).toBe(true);
  });

  it("there is no bulk or hard delete: the collection path answers 404", async () => {
    const { DELETE } = await import("@/app/api/admin/[...rest]/route");
    const res = await DELETE(); // DELETE /api/admin/comments/ lands on the catch-all: no collection route exists
    expect(res.status).toBe(404);
  });
});

describe("/admin/comments page", () => {
  it("lists newest first, shows mode/slug, never the reader's email, and shows the audit of a removed comment", async () => {
    const { store, first } = await seed();
    await store.remove(first.id, "ספאם", ADMIN.user.uid);
    const { default: Page } = await import("@/app/admin/comments/page");
    const html = renderToStaticMarkup(await Page());
    expect(html.indexOf(">שנייה<")).toBeGreaterThan(-1);
    expect(html.indexOf(">שנייה<")).toBeLessThan(html.indexOf(">ראשונה<")); // newest first (comment bodies)
    expect(html).toContain("together/two");
    expect(html).toContain("philosopher/on-time");
    expect(html).not.toContain("dana@example.com");
    expect(html).toContain("ספאם");
    expect(html).toContain(ADMIN.user.uid);
    expect(html).toMatch(/<time[^>]+dateTime=/i);
  });

  it("the admin layout is Hebrew and right-to-left", async () => {
    // next/font/google only runs inside Next's compiler; the layout's class names don't matter here.
    vi.doMock("@/components/fonts", () => ({ fontVariables: "fonts" }));
    const { default: Layout } = await import("@/app/admin/layout");
    const html = renderToStaticMarkup(Layout({ children: null }));
    expect(html).toMatch(/<html[^>]*lang="he"[^>]*dir="rtl"/);
  });
});
