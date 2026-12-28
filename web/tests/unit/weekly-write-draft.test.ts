// write-draft as the weekly job calls it (security reviews 2 and 3, 2026-10-24): mode and slug come from the
// arguments, never from meta.json, and --overwrite replaces only this run's own pipeline draft. The real CLI runs
// from a throwaway copy of web/scripts/content and web/src/lib, so it can never touch the repo's items.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const WEB = path.resolve(__dirname, "../..");
let root: string;

beforeAll(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "write-draft-"));
  fs.cpSync(path.join(WEB, "scripts/content"), path.join(root, "web/scripts/content"), { recursive: true });
  fs.cpSync(path.join(WEB, "src/lib"), path.join(root, "web/src/lib"), { recursive: true });
  fs.symlinkSync(path.join(WEB, "node_modules"), path.join(root, "web/node_modules"), "dir");
  fs.copyFileSync(path.join(WEB, "package.json"), path.join(root, "web/package.json"));
  fs.mkdirSync(path.join(root, "web/content"), { recursive: true });
  fs.copyFileSync(path.join(WEB, "content/tags.json"), path.join(root, "web/content/tags.json"));
  fs.mkdirSync(path.join(root, "content-runs/first"), { recursive: true });
  fs.writeFileSync(path.join(root, "content-runs/first/body.md"), "גוף הטיוטה.\n");
});
afterAll(() => fs.rmSync(root, { recursive: true, force: true }));

const meta = (over: Record<string, unknown> = {}) => {
  const m = { mode: "developer", type: "post", slug: "first", title: "כותרת", category: "כללי", tags: [], publishedAt: "2026-10-26", run: "content-runs/first", ...over };
  fs.writeFileSync(path.join(root, "content-runs/first/meta.json"), JSON.stringify(m));
};
const cli = (...args: string[]) =>
  spawnSync(process.execPath, [path.join(root, "web/scripts/content/pipeline.mjs"), "write-draft", "content-runs/first/meta.json", "content-runs/first/body.md", ...args], {
    cwd: root,
    encoding: "utf8",
  });
const item = (mode: string, slug: string) => path.join(root, "web/content/items", mode, `${slug}.md`);
const put = (mode: string, slug: string, text: string) => {
  fs.mkdirSync(path.dirname(item(mode, slug)), { recursive: true });
  fs.writeFileSync(item(mode, slug), text);
};

describe("write-draft --mode --slug", () => {
  it("a hostile meta.json (other mode, other slug, other run) is overridden by the arguments", () => {
    meta({ mode: "philosopher", slug: "his-published-item", run: "content-runs/his-published-item" });
    const r = cli("--mode", "developer", "--slug", "first", "--dry-run");
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/^would write web\/content\/items\/developer\/first\.md/);
    expect(r.stdout).toContain("ref: content-runs/first");
    expect(r.stdout).not.toContain("his-published-item");
  });

  it("never overwrites a published item, even with --overwrite", () => {
    meta();
    const his = "---\nmode: developer\nstatus: published\nsource:\n  kind: pipeline\n  ref: content-runs/first\n---\nשלו\n";
    put("developer", "first", his);
    const r = cli("--mode", "developer", "--slug", "first", "--overwrite");
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/not this run's pipeline draft/);
    expect(fs.readFileSync(item("developer", "first"), "utf8")).toBe(his);
  });

  it("never overwrites another run's draft or an imported draft", () => {
    meta();
    for (const text of [
      "---\nstatus: draft\nsource:\n  kind: pipeline\n  ref: content-runs/first-2\n---\nx\n",
      "---\nstatus: draft\nsource:\n  kind: import\n  ref: content-runs/first\n---\nx\n",
    ]) {
      put("developer", "first", text);
      expect(cli("--mode", "developer", "--slug", "first", "--overwrite").status).toBe(2);
      expect(fs.readFileSync(item("developer", "first"), "utf8")).toBe(text);
    }
  });

  it("replaces this run's own pipeline draft, as status: draft at the expected path", () => {
    meta();
    put("developer", "first", "---\nstatus: draft\nsource:\n  kind: pipeline\n  ref: content-runs/first\n---\nישן\n");
    const r = cli("--mode", "developer", "--slug", "first", "--overwrite");
    expect(r.status).toBe(0);
    expect(r.stdout).toContain("wrote web/content/items/developer/first.md (status: draft)");
    const text = fs.readFileSync(item("developer", "first"), "utf8");
    expect(text).toMatch(/^status: draft$/m);
    expect(text).toContain("גוף הטיוטה");
  });

  it("refuses --overwrite without --mode/--slug, a bad slug, a bad mode, and a symlinked target", () => {
    meta();
    expect(cli("--overwrite").status).toBe(2);
    expect(cli("--mode", "developer", "--slug", "../x").status).toBe(2);
    expect(cli("--mode", "developer", "--slug", "first.*").status).toBe(2);
    expect(cli("--mode", "admin", "--slug", "first").status).toBe(2);
    expect(cli("--mode", "developer").status).toBe(2);
    fs.rmSync(item("developer", "first"), { force: true });
    const outside = path.join(root, "outside.md");
    fs.writeFileSync(outside, "---\nstatus: draft\nsource:\n  kind: pipeline\n  ref: content-runs/first\n---\nx\n");
    fs.symlinkSync(outside, item("developer", "first"));
    expect(cli("--mode", "developer", "--slug", "first", "--overwrite").status).toBe(2);
    expect(fs.readFileSync(outside, "utf8")).toContain("ref: content-runs/first\n---\nx");
  });
});

describe("write-draft enforces the tag registry", () => {
  it("rejects an unregistered tag, writes nothing and says to register it first", () => {
    meta({ mode: "philosopher", tags: ["אחדות", "תג-שלא-רשום"] });
    fs.rmSync(item("philosopher", "first"), { force: true });
    const r = cli("--mode", "philosopher", "--slug", "first");
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/unregistered tag.*תג-שלא-רשום.*Register them in web\/content\/tags\.json first/s);
    expect(fs.existsSync(item("philosopher", "first"))).toBe(false);
  });

  it("rejects a tag registered for another mode only", () => {
    meta({ mode: "developer", tags: ["אחדות"] });
    expect(cli("--mode", "developer", "--slug", "first", "--dry-run").status).toBe(2);
  });

  it("accepts registered tags", () => {
    meta({ mode: "philosopher", tags: ["אחדות"] });
    const r = cli("--mode", "philosopher", "--slug", "first", "--dry-run");
    expect(r.status).toBe(0);
    expect(r.stdout).toContain("אחדות");
  });
});
