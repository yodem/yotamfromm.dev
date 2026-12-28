// r8 security review: a hidden item is unreachable through getItem (the comments and views APIs use it), drafts or not.
// The real hidden projects went to content/trash (Yotam, admin, 2026-11-05), so the guard is tested on a fixture.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { getItem } from "@/lib/items";

const ITEM = (slug: string, extra: string) =>
  `---\nmode: developer\ntype: post\ntitle: "${slug}"\nsummary: "fixture"\ncategory: ai-enablement\ntags: []\nlang: en\n${extra}publishedAt: "2026-11-05"\n---\n\nbody\n`;

let dir: string;
beforeAll(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "items-hidden-"));
  fs.mkdirSync(path.join(dir, "items", "developer"), { recursive: true });
  fs.writeFileSync(path.join(dir, "items", "developer", "secret.md"), ITEM("secret", "status: draft\nhidden: true\n"));
  fs.writeFileSync(path.join(dir, "items", "developer", "visible.md"), ITEM("visible", "status: published\n"));
  vi.stubEnv("CONTENT_DIR", dir);
});
afterAll(() => {
  vi.unstubAllEnvs();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe("getItem and hidden items", () => {
  it("a hidden item is not returned, even with drafts included", () => {
    expect(getItem("developer", "secret")).toBeUndefined();
    expect(getItem("developer", "secret", { includeDrafts: true })).toBeUndefined();
  });
  it("is returned only when a caller asks for hidden items", () => {
    expect(getItem("developer", "secret", { includeDrafts: true, includeHidden: true })?.slug).toBe("secret");
  });
  it("still returns a visible published item", () => {
    expect(getItem("developer", "visible")?.slug).toBe("visible");
  });
});
