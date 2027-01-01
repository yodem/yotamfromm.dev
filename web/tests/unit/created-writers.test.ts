// Every writer of an item file: a new item gets createdAt on the day it is made, and none drops or rewrites it.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import matter from "gray-matter";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildDraftItem } from "../../scripts/content/draft-item";
import { keptFields, renderItem } from "../../scripts/import/import";
import type { ContentStore } from "@/lib/content-store/types";
import { saveItem } from "@/lib/editor";
import { ContentItem } from "@/lib/schema";

const today = () => new Date().toISOString().slice(0, 10);

function memoryStore(files: Record<string, string>): ContentStore {
  const store = {
    read: async (p: string) => files[p] ?? null,
    exists: async (p: string) => p in files,
    list: async () => [],
    commit: async (changes: readonly { path: string; content: string }[]) => {
      for (const c of changes) files[c.path] = String(c.content);
      return { sha: "test" };
    },
  };
  return store as unknown as ContentStore;
}

const form = (over: Record<string, unknown> = {}) => ({
  intent: "edit" as const, mode: "developer" as const, slug: "x", type: "post" as const, title: "T", summary: "S", category: "ai-workflow",
  seriesSlug: "", seriesOrder: "", tags: "", status: "draft" as const, publishedAt: "2026-10-27", comments: false, abstract: "", body: "Body.",
  ...over,
});

describe("admin save", () => {
  const files: Record<string, string> = {};
  const store = memoryStore(files);
  const data = () => matter(Object.values(files)[0], {}).data;
  const rewrite = (from: RegExp, to: string) => {
    const key = Object.keys(files)[0];
    files[key] = files[key].replace(from, to);
  };

  it("a new item gets today, and a form value never sets it", async () => {
    await saveItem({ ...form({ intent: "create", publishedAt: "2999-01-01" }), createdAt: "2000-01-01" } as ReturnType<typeof form>, store);
    expect(data().createdAt).toBe(today());
    expect(Object.values(files)[0]).toMatch(/^createdAt: '\d{4}-\d{2}-\d{2}'$/m); // quoted in YAML
  });

  it("a new item with an earlier publication date was created then", async () => {
    const own: Record<string, string> = {};
    await saveItem(form({ intent: "create", publishedAt: "2024-03-03" }), memoryStore(own));
    expect(matter(Object.values(own)[0], {}).data.createdAt).toBe("2024-03-03");
  });

  it("an edit keeps createdAt and createdApprox, even when publishedAt changes", async () => {
    rewrite(/^createdAt: .*$/m, "createdAt: '2025-05-05'\ncreatedApprox: true");
    expect((await saveItem({ ...form({ publishedAt: "2026-12-31" }), createdAt: "2000-01-01" } as ReturnType<typeof form>, store)).ok).toBe(true);
    expect(data()).toMatchObject({ createdAt: "2025-05-05", createdApprox: true, publishedAt: "2026-12-31" });
  });

  it("an edit of an item without createdAt pins its old publication date", async () => {
    rewrite(/^createdAt: .*\n/m, "");
    await saveItem(form({ publishedAt: "2027-01-01" }), store);
    expect(data()).toMatchObject({ createdAt: "2026-12-31", publishedAt: "2027-01-01" });
  });
});

describe("pipeline draft", () => {
  const input = { mode: "developer" as const, type: "post" as const, slug: "first", title: "T", category: "c", body: "B", publishedAt: "2026-10-26", run: "content-runs/first" };

  it("a new draft gets today; a given day and the estimate mark are kept", () => {
    expect(buildDraftItem({ ...input, publishedAt: "2999-01-01" }, ContentItem).item.createdAt).toBe(today());
    const { item } = buildDraftItem({ ...input, createdAt: "2025-02-02", createdApprox: true }, ContentItem);
    expect(item).toMatchObject({ createdAt: "2025-02-02", createdApprox: true });
  });

  it("a draft with an earlier publication date and no creation day takes that date", () => {
    expect(buildDraftItem({ ...input, publishedAt: "2024-03-03" }, ContentItem).item.createdAt).toBe("2024-03-03");
  });

  describe("write-draft --overwrite (the real CLI on a throwaway copy)", () => {
    const WEB = path.resolve(__dirname, "../..");
    let root = "";
    const target = () => path.join(root, "web/content/items/developer/first.md");
    const write = (...extra: string[]) => {
      const r = spawnSync(
        process.execPath,
        [path.join(root, "web/scripts/content/pipeline.mjs"), "write-draft", path.join(root, "meta.json"), path.join(root, "body.md"), "--mode", "developer", "--slug", "first", ...extra],
        { encoding: "utf8", cwd: root },
      );
      expect(r.status, r.stderr).toBe(0);
    };
    const replace = (to: string) => fs.writeFileSync(target(), fs.readFileSync(target(), "utf8").replace(/^createdAt: .*\n/m, to));

    beforeAll(() => {
      root = fs.mkdtempSync(path.join(os.tmpdir(), "created-draft-"));
      fs.cpSync(path.join(WEB, "scripts/content"), path.join(root, "web/scripts/content"), { recursive: true });
      fs.cpSync(path.join(WEB, "src/lib"), path.join(root, "web/src/lib"), { recursive: true });
      fs.symlinkSync(path.join(WEB, "node_modules"), path.join(root, "web/node_modules"), "dir");
      fs.copyFileSync(path.join(WEB, "package.json"), path.join(root, "web/package.json"));
      fs.mkdirSync(path.join(root, "web/content"), { recursive: true });
      fs.copyFileSync(path.join(WEB, "content/tags.json"), path.join(root, "web/content/tags.json"));
      fs.writeFileSync(path.join(root, "body.md"), "body\n");
      fs.writeFileSync(path.join(root, "meta.json"), JSON.stringify({ mode: "developer", type: "post", slug: "first", title: "T", category: "c", tags: [], publishedAt: "2026-10-26", run: "content-runs/first" }));
    });
    afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

    it("keeps the draft's createdAt and createdApprox", () => {
      write();
      replace("createdAt: '2025-03-03'\ncreatedApprox: true\n");
      write("--overwrite");
      expect(matter(fs.readFileSync(target(), "utf8")).data).toMatchObject({ createdAt: "2025-03-03", createdApprox: true });
    });

    it("a draft without createdAt takes its old publication date, not today", () => {
      replace("");
      write("--overwrite");
      expect(matter(fs.readFileSync(target(), "utf8")).data.createdAt).toBe("2026-10-26");
    });
  });
});

describe("importer re-import", () => {
  const fm: Parameters<typeof renderItem>[0] = { mode: "philosopher", type: "post", title: "t", category: "c", tags: [], publishedAt: "2000-01-01", source: { kind: "drive", ref: "r" } };

  it("keeps createdAt and createdApprox, quoted or not", () => {
    for (const head of ['---\ncreatedAt: "2025-04-04"\ncreatedApprox: true', "---\ncreatedAt: 2025-04-04\ncreatedApprox: true"]) {
      const md = renderItem(fm, "body", undefined, keptFields(head));
      expect(md).toContain('createdAt: "2025-04-04"');
      expect(matter(md).data).toMatchObject({ createdAt: "2025-04-04", createdApprox: true });
    }
  });

  it("with an estimated date, keeps the file's source note and not the manifest's", () => {
    const head = '---\ncreatedApprox: true\nsource: {"kind":"drive","ref":"r","note":"date estimated from the text"}';
    const stale = { ...fm, source: { kind: "drive" as const, ref: "r", note: "last-modified date (date-from-drive-modified)" } };
    expect(matter(renderItem(stale, "body", undefined, keptFields(head))).data.source.note).toBe("date estimated from the text");
    expect(matter(renderItem(stale, "body", undefined, keptFields("---\nstatus: draft"))).data.source.note).toBe(stale.source.note);
  });

  it("adds neither field to an item that has none", () => {
    expect(renderItem(fm, "body", undefined, keptFields("---\nstatus: draft"))).not.toMatch(/created/);
  });
});
