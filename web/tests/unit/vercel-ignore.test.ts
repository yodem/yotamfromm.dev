import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const SCRIPT = join(process.cwd(), "scripts/vercel-ignore.mjs");
const SKIP = 0;
const BUILD = 1;

describe("vercel-ignore.mjs", () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });

  /** Commits `changed` on top of a base commit and runs the script from web/, as Vercel does. */
  function runOn(changed: Record<string, string>, prev: string | undefined = "HEAD~1") {
    const dir = mkdtempSync(join(tmpdir(), "vercel-ignore-"));
    dirs.push(dir);
    const git = (...args: string[]) => {
      const r = spawnSync("git", ["-c", "user.email=a@test", "-c", "user.name=a", "-c", "core.hooksPath=/dev/null", ...args], { cwd: dir });
      expect(r.status).toBe(0);
    };
    const write = (files: Record<string, string>) => {
      for (const [p, body] of Object.entries(files)) {
        mkdirSync(dirname(join(dir, p)), { recursive: true });
        writeFileSync(join(dir, p), body);
      }
      git("add", "-A");
    };
    git("init", "-q");
    write({ "web/src/a.ts": "x\n", "docs/a.md": "a\n" });
    git("commit", "-qm", "base");
    write(changed);
    git("commit", "-qm", "change");
    const env = { ...process.env, VERCEL_GIT_COMMIT_SHA: "HEAD", VERCEL_GIT_PREVIOUS_SHA: prev };
    return spawnSync(process.execPath, [SCRIPT], { cwd: join(dir, "web"), env }).status;
  }

  it("skips when only run folders, docs and repo tooling change", () => {
    expect(runOn({ "content-runs/x/draft.md": "d\n", "docs/b.md": "b\n", ".claude/x": "c\n", "AGENTS.md": "a\n" })).toBe(SKIP);
  });

  it("builds when a skipped path changes together with web/", () => {
    expect(runOn({ "docs/b.md": "b\n", "web/src/a.ts": "y\n" })).toBe(BUILD);
  });

  it("builds for a path that is not on the list", () => {
    expect(runOn({ "voice/together.md": "v\n" })).toBe(BUILD);
  });

  it("builds on a branch's first deployment", () => {
    expect(runOn({ "docs/b.md": "b\n" }, "")).toBe(BUILD);
  });

  it("builds when the previous commit is not in the clone", () => {
    expect(runOn({ "docs/b.md": "b\n" }, "0123456789012345678901234567890123456789")).toBe(BUILD);
  });
});
