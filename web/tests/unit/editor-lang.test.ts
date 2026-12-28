// r12 review: an admin save keeps the item's language (the developer section is English now); a new item takes its
// mode's language (developer en, the rest he).
import matter from "gray-matter";
import { describe, expect, it } from "vitest";
import type { ContentStore } from "@/lib/content-store/types";
import { saveItem } from "@/lib/editor";

function memoryStore(files: Record<string, string>): ContentStore {
  const store = {
    read: async (p: string, enc?: "utf8") => (p in files ? (enc ? files[p] : Buffer.from(files[p])) : null),
    exists: async (p: string) => p in files,
    list: async () => [],
    commit: async (changes: readonly { path: string; content: string | Buffer }[]) => {
      for (const c of changes) files[c.path] = String(c.content);
      return { sha: "test" };
    },
  };
  return store as unknown as ContentStore;
}

const form = (over: Record<string, unknown>) => ({
  intent: "edit" as const, mode: "developer" as const, slug: "x", type: "post" as const, title: "T", summary: "S", category: "ai-workflow",
  seriesSlug: "", seriesOrder: "", tags: "", status: "draft" as const, publishedAt: "2026-10-27", comments: false, abstract: "", body: "Body.",
  ...over,
});

const langOf = (files: Record<string, string>) => {
  const key = Object.keys(files).find((k) => k.endsWith("/x.md"))!;
  return matter(files[key]).data.lang;
};

describe("saveItem keeps the language", () => {
  it("an edit of an English developer item stays English", async () => {
    const files: Record<string, string> = {};
    const store = memoryStore(files);
    await saveItem(form({ intent: "create" }), store);
    const key = Object.keys(files)[0];
    files[key] = files[key].replace(/^lang: .*$/m, "lang: en");
    const r = await saveItem(form({ title: "Edited" }), store);
    expect(r.ok).toBe(true);
    expect(langOf(files)).toBe("en");
  });
  it("an edit of a Hebrew item stays Hebrew, in any mode", async () => {
    const files: Record<string, string> = {};
    const store = memoryStore(files);
    await saveItem(form({ intent: "create", mode: "philosopher", category: "פילוסופיה" }), store);
    await saveItem(form({ mode: "philosopher", category: "פילוסופיה", title: "ערוך" }), store);
    expect(langOf(files)).toBe("he");
  });
  it("a new developer item is English; a new philosopher item is Hebrew", async () => {
    const dev: Record<string, string> = {};
    await saveItem(form({ intent: "create" }), memoryStore(dev));
    expect(langOf(dev)).toBe("en");
    const phil: Record<string, string> = {};
    await saveItem(form({ intent: "create", mode: "philosopher", category: "פילוסופיה" }), memoryStore(phil));
    expect(langOf(phil)).toBe("he");
  });
});
