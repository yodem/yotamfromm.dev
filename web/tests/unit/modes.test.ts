import { describe, expect, it } from "vitest";
import { counterpart, MODE_HOME, modeOfPath, normalise, sectionOf } from "@/lib/modes";
import { STATIC_ROUTES } from "@/lib/routes";
import { MODES } from "@/lib/schema";

describe("modeOfPath", () => {
  it("reads the mode from the first segment, null for shared pages", () => {
    expect(modeOfPath("/developer/blog/x/")).toBe("developer");
    expect(modeOfPath("/together/")).toBe("together");
    expect(modeOfPath("/philosopher/articles/a/?q=1#n")).toBe("philosopher");
    for (const p of ["/", "/about/", "/tags/קהלת/", "/phil/"]) expect(modeOfPath(p)).toBeNull();
  });
});

describe("counterpart: the mode toggle's map", () => {
  const cases: [string, "developer" | "together" | "philosopher", string][] = [
    // home <-> home
    ["/developer/", "philosopher", "/philosopher/"],
    ["/philosopher/", "together", "/together/"],
    ["/together/", "developer", "/developer/"],
    // blog <-> blog (every mode has a full posts index, R6)
    ["/developer/blog/", "philosopher", "/philosopher/blog/"],
    ["/philosopher/blog/", "developer", "/developer/blog/"],
    ["/philosopher/blog/", "together", "/together/posts/"],
    ["/developer/blog/some-post/", "together", "/together/posts/"],
    ["/philosopher/posts/p/", "developer", "/developer/blog/"],
    ["/together/posts/p/", "developer", "/developer/blog/"],
    ["/together/posts/p/", "philosopher", "/philosopher/blog/"],
    // articles <-> writing, projects -> articles
    ["/philosopher/articles/", "developer", "/developer/blog/"],
    ["/philosopher/articles/a/", "developer", "/developer/blog/"],
    ["/developer/projects/academic-writer/", "philosopher", "/philosopher/articles/"],
    ["/developer/projects/academic-writer/", "together", "/together/"],
    ["/developer/projects/", "philosopher", "/philosopher/articles/"],
    ["/philosopher/articles/", "together", "/together/posts/"],
    // no counterpart: the other mode's home
    ["/developer/cv/", "philosopher", "/philosopher/"],
    ["/developer/cv/", "together", "/together/"],
    ["/philosopher/series/s/", "developer", "/developer/"],
    // series <-> series where the target mode has series pages
    ["/philosopher/series/s/", "together", "/together/series/"],
    ["/together/series/s/", "philosopher", "/philosopher/series/"],
    ["/together/series/", "philosopher", "/philosopher/series/"],
    ["/philosopher/category/c/", "developer", "/developer/"],
    // shared pages: the target mode's home
    ["/", "developer", "/developer/"],
    ["/about/", "philosopher", "/philosopher/"],
    ["/tags/x/", "together", "/together/"],
    ["/search/?q=a", "developer", "/developer/"],
  ];
  it.each(cases)("%s -> %s = %s", (from, to, want) => {
    expect(counterpart(from, to)).toBe(want);
  });

  it("keeps the path when the target is the current mode (normalised)", () => {
    expect(counterpart("/developer/blog/x", "developer")).toBe("/developer/blog/x/");
    expect(counterpart("/together/series/s/", "together")).toBe("/together/series/s/");
  });

  it("every cross-mode target is a static index page that exists", () => {
    const samples = cases.map((c) => c[0]).concat(["/developer/cv/", "/philosopher/articles/x/"]);
    for (const from of samples) {
      for (const to of MODES) {
        const out = counterpart(from, to);
        if (modeOfPath(from) === to) continue;
        expect(STATIC_ROUTES as readonly string[]).toContain(out);
        expect(modeOfPath(out)).toBe(to);
      }
    }
  });

  it("each mode's home is its own mode", () => {
    for (const m of MODES) expect(modeOfPath(MODE_HOME[m])).toBe(m);
  });
});

describe("helpers", () => {
  it("normalise adds slashes and drops query and hash", () => {
    expect(normalise("")).toBe("/");
    expect(normalise("developer/cv?x#y")).toBe("/developer/cv/");
  });
  it("sectionOf", () => {
    expect(sectionOf("/philosopher/category/x/")).toBe("category");
    expect(sectionOf("/developer/blog/")).toBe("blog");
    expect(sectionOf("/about/")).toBeNull();
  });
});
