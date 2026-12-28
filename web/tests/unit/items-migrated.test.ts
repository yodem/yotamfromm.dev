import { describe, expect, it } from "vitest";
import { getItems, getPublished } from "@/lib/items";
import { MODES } from "@/lib/schema";

// The real content folder: the v1 samples migrated into content/items/<mode>/ (Phase 1 Task 3).
describe("migrated items", () => {
  const all = getItems({ includeDrafts: true });

  // Round 2 (S8, D3): the invented samples are gone and Yotam's real writing enters as drafts, so only the
  // developer projects are published; every mode still has content (drafts) for the preview.
  it("all parse (getItems throws on any invalid frontmatter) and every mode has content", () => {
    expect(all.length).toBeGreaterThanOrEqual(13);
    for (const m of MODES) expect(all.filter((i) => i.mode === m).length).toBeGreaterThan(0);
    expect(getPublished({ mode: "developer" }).length).toBeGreaterThan(0);
  });

  // r12: developer items move to English (lang en) one by one; every other item stays Hebrew
  it("are Hebrew outside developer, with Hebrew titles for the Hebrew writing", () => {
    for (const i of all.filter((x) => x.mode !== "developer")) expect(i.lang, i.slug).toBe("he");
    for (const i of all.filter((x) => x.mode === "developer")) expect(["he", "en"], i.slug).toContain(i.lang);
    for (const i of all.filter((x) => x.type !== "project" && x.lang === "he")) expect(i.title, i.slug).toMatch(/[֐-׿]/);
  });

  it("keeps projects as type project in developer, maagarim-reader published (G12)", () => {
    const projects = all.filter((i) => i.type === "project");
    expect(projects.map((p) => p.slug).sort()).toEqual(
      [
        "academic-writer", "agentic-label-engineering", "anki",
        "jewish-philosophy", "learn-toolkit", "maagarim-reader", "nli-newspapers-mcp", "orchestration",
        "video-studio", "yotamfromm-dev",
      ],
    );
    expect(projects.every((p) => p.mode === "developer")).toBe(true);
    expect(all.find((i) => i.slug === "maagarim-reader")?.status).toBe("published");
    expect(getPublished().some((i) => i.slug === "maagarim-reader")).toBe(true);
  });

  // S8: no invented example survives. The three former developer samples are now real, published items (G12); the
  // philosopher and together samples were deleted.
  it("has no sample items left, and the deleted samples are gone", () => {
    expect(all.filter((i) => i.sample).map((i) => i.slug)).toEqual([]);
    for (const slug of ["questions-i-work-on", "dating-the-stam", "where-the-tool-meets-the-text"]) {
      expect(all.some((i) => i.slug === slug), slug).toBe(false);
    }
    for (const slug of ["claude-writes-codex-reviews", "deterministic-gates", "hidden-tests-trial"]) {
      expect(all.find((i) => i.slug === slug)?.status, slug).toBe("published"); // G12
    }
  });

  // The only article with an abstract was the deleted sample (S8); abstract stays optional in the schema.
  it("has philosopher articles, and a series in together and philosopher", () => {
    expect(all.some((i) => i.mode === "philosopher" && i.type === "article")).toBe(true);
    expect(all.some((i) => i.mode === "together" && i.series)).toBe(true);
    expect(all.some((i) => i.mode === "philosopher" && i.series)).toBe(true);
  });
});
