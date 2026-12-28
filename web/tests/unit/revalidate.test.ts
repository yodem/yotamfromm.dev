import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath }));

beforeEach(() => revalidatePath.mockClear());

describe("revalidatePost (finding 3: editor changes must reach the prerendered public pages)", () => {
  it("drops the post page, the mode home and the home page, the feeds and the sitemap (v3 paths, no locale)", async () => {
    const { revalidatePost } = await import("../../src/lib/revalidate");
    revalidatePost("phil", "my-post");
    const calls = revalidatePath.mock.calls.map((c) => (c[1] ? `${c[0]} (${c[1]})` : c[0])).sort();
    expect(calls).toEqual(
      [
        "/philosopher/posts/my-post",
        "/philosopher",
        "/",
        "/rss (layout)", // every /rss/<feed>.xml (route handlers are tagged under their segment)
        "/sitemap.xml (layout)",
      ].sort(),
    );
  });

  it("uses the developer mode's own paths for a dev post", async () => {
    const { postTargets } = await import("../../src/lib/revalidate");
    const paths = postTargets("dev", "x-y").map((t) => t.path);
    expect(paths).toContain("/developer/blog/x-y");
    expect(paths).toContain("/developer/blog");
    expect(paths.some((p) => p.includes("philosopher"))).toBe(false);
  });
});
