// code-review-x round 2 (HIGH x2): the items route's failure paths.
//  1. Unpublish: if the public cover cannot be withdrawn, nothing is saved (no draft with a public cover).
import { beforeEach, describe, expect, it, vi } from "vitest";

const calls = vi.hoisted(() => ({ saved: [] as unknown[], sync: [] as string[], syncThrows: false }));
vi.mock("@/lib/session", () => ({ getSession: async () => ({ user: { uid: "stub:1001", githubId: "1001", name: "Yotam" } }) }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/editor", async (orig) => {
  const real = (await orig()) as Record<string, unknown>;
  return {
    ...real,
    isEditorEnabled: () => true,
    saveItem: (f: unknown) => {
      calls.saved.push(f);
      return { ok: true };
    },
    syncCover: async (i: { status: string }) => {
      calls.sync.push(i.status);
      if (calls.syncThrows) throw new Error("EACCES");
      return i.status === "draft" ? "withdrawn" : "promoted";
    },
  };
});

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("E2E_STUB", "1");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("ADMIN_GITHUB_ID", "1001");
  calls.saved = [];
  calls.sync = [];
  calls.syncThrows = false;
});

async function post(status: "draft" | "published") {
  const { makeCsrfToken } = await import("@/lib/csrf");
  const { appSecret } = await import("@/lib/config");
  const form = new FormData();
  const fields: Record<string, string> = {
    csrf: makeCsrfToken(appSecret()!, "stub:1001"),
    intent: "edit", mode: "philosopher", slug: "some-item", type: "post", title: "כותרת", summary: "", category: "x",
    seriesSlug: "", seriesOrder: "", tags: "", status, publishedAt: "2026-01-01", abstract: "", body: "גוף",
  };
  for (const [k, v] of Object.entries(fields)) form.set(k, v);
  const { POST } = await import("@/app/api/admin/items/route");
  const res = await POST(new Request("http://localhost/api/admin/items/", { method: "POST", headers: { host: "localhost", origin: "http://localhost" }, body: form }));
  return { status: res.status, location: res.headers.get("location") ?? "" };
}

describe("POST /api/admin/items failure paths", () => {
  it("unpublish whose cover withdrawal fails saves nothing and says why", async () => {
    calls.syncThrows = true;
    const r = await post("draft");
    expect(r.status).toBe(303);
    expect(r.location).toContain("error=cover");
    expect(r.location).not.toContain("saved=1");
    expect(calls.saved).toEqual([]);
  });

  it("unpublish withdraws the cover before it saves", async () => {
    const r = await post("draft");
    expect(calls.sync).toEqual(["draft"]);
    expect(calls.saved).toHaveLength(1);
    expect(r.location).toContain("saved=1");
    expect(r.location).toContain("cover=withdrawn");
  });

  it("publish saves, then promotes the cover", async () => {
    const r = await post("published");
    expect(calls.saved).toHaveLength(1);
    expect(calls.sync).toEqual(["published"]);
    expect(r.location).toContain("cover=promoted");
  });
});
