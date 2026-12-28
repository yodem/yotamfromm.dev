// Process hygiene for the weekly job (security reviews of 2026-10-24, G16/G18):
//   - integrityGuard: a digest of every protected file, taken when the job starts and compared before each model step
//     and each gate. A model step that edited a script, a command, a library the CLI loads or an item (anything
//     outside its run folder) aborts the run before the edited code can run.
//   - gitDirty: a real run refuses to start when the pipeline's code differs from the commit it runs (git status).
//   - takeSecret: read a secret from the environment once and delete it, so no child process inherits it.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

/** What a model step may never change. content-runs/ (its own folder) is deliberately not here. */
export const PROTECTED_PATHS = [
  "web/scripts/content",
  "web/src/lib",
  "web/content/items",
  "web/content/cv-facts.json",
  "web/content/labels.json",
  "web/package.json",
  "web/package-lock.json",
  "package.json",
  ".claude",
  "voice",
  "ops",
];
/** The code a real run must find committed (git status clean) before it starts. */
export const CODE_PATHS = ["web/scripts/content", "web/src/lib", ".claude"];

const SKIP_DIRS = new Set(["node_modules", ".git", ".next", "content-runs"]);

/** relative path → sha256 of every file under `paths` (a missing path is simply absent). Symlinks count by target. */
export function digestTree(root: string, paths: readonly string[] = PROTECTED_PATHS): Map<string, string> {
  const out = new Map<string, string>();
  const visit = (rel: string) => {
    const abs = path.join(root, rel);
    let st: fs.Stats;
    try {
      st = fs.lstatSync(abs);
    } catch {
      return;
    }
    if (st.isSymbolicLink()) {
      out.set(rel, `link:${fs.readlinkSync(abs)}`);
      return;
    }
    if (st.isDirectory()) {
      if (SKIP_DIRS.has(path.basename(rel))) return;
      for (const name of fs.readdirSync(abs).sort()) visit(path.join(rel, name));
      return;
    }
    if (st.isFile()) out.set(rel, createHash("sha256").update(fs.readFileSync(abs)).digest("hex"));
  };
  for (const p of paths) visit(p);
  return out;
}

/** null when equal; else a short list of what was changed, added or removed. */
export function diffDigests(before: Map<string, string>, after: Map<string, string>): string | null {
  const changes: string[] = [];
  for (const [k, v] of after) {
    if (!before.has(k)) changes.push(`added ${k}`);
    else if (before.get(k) !== v) changes.push(`changed ${k}`);
  }
  for (const k of before.keys()) if (!after.has(k)) changes.push(`removed ${k}`);
  if (!changes.length) return null;
  return changes.slice(0, 5).join(", ") + (changes.length > 5 ? ` and ${changes.length - 5} more` : "");
}

/** The guard the job checks (JobDeps.integrity). `accept` re-takes the baseline after the job's own write. */
export function integrityGuard(root: string, paths: readonly string[] = PROTECTED_PATHS): { check: () => string | null; accept: () => void } {
  let base = digestTree(root, paths);
  return {
    check: () => diffDigests(base, digestTree(root, paths)),
    accept: () => {
      base = digestTree(root, paths);
    },
  };
}

/** `git status --porcelain` over the code paths: null when clean, else the first lines (or why git could not tell). */
export function gitDirty(root: string, paths: readonly string[] = CODE_PATHS): string | null {
  const r = spawnSync("git", ["status", "--porcelain", "--untracked-files=all", "--", ...paths], { cwd: root, encoding: "utf8" });
  if (r.status !== 0) return `git status failed: ${(r.stderr || r.error?.message || "").trim().slice(0, 200)}`;
  const lines = r.stdout.split("\n").filter(Boolean);
  return lines.length ? lines.slice(0, 5).join("; ") : null;
}

/** Read a secret once and remove it from the environment, so no process spawned later inherits it. */
export function takeSecret(env: Record<string, string | undefined>, name: string): string | undefined {
  const v = env[name];
  delete env[name];
  return v;
}
