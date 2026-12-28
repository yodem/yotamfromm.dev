// Codex image adapter: `codex exec --json --enable image_generation` in a read-only sandbox, on the Mac only.
// Codex keeps the image under ~/.codex/generated_images/<thread-id>/; the adapter reads the thread id from the JSONL
// events and accepts only a PNG in THAT thread's folder written after the run started (a path the events name is
// used only when it is one of those). No thread id or no fresh PNG there → no image, and the caller uses the
// placeholder: another thread's image must never be published as this cover.
// Everything that touches the system is injected (CodexDeps) so tests never shell out.
import { spawn } from "node:child_process";
import { readdir, readFile, stat, access } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

export interface RunResult {
  code: number;
  stdout: string;
  stderr: string;
}

export interface CodexDeps {
  bin: string;
  home: string;
  /** Codex's working root for the run (an empty scratch dir; nothing is written there). */
  workdir: string;
  timeoutMs: number;
  run: (bin: string, args: string[], opts: { cwd: string; timeoutMs: number }) => Promise<RunResult>;
  /** PNG files under dir, recursively, with mtimes. Missing dir → []. */
  listPngs: (dir: string) => Promise<{ file: string; mtimeMs: number }[]>;
  readFile: (file: string) => Promise<Buffer>;
  exists: (file: string) => Promise<boolean>;
}

const RULES =
  "Use your image generation tool to create exactly one image from the prompt below. Do not run shell commands, do " +
  "not read or edit files, and do not ask questions. When the image exists, reply with the single word: done.";

export async function codexAvailable(d: CodexDeps): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!(await d.exists(d.bin))) return { ok: false, reason: `codex binary not found at ${d.bin}` };
  const v = await d.run(d.bin, ["--version"], { cwd: d.workdir, timeoutMs: 15000 }).catch((e) => ({ code: 1, stdout: "", stderr: String(e) }));
  if (v.code !== 0) return { ok: false, reason: `codex --version failed: ${v.stderr.trim().slice(0, 200)}` };
  const f = await d.run(d.bin, ["features", "list"], { cwd: d.workdir, timeoutMs: 15000 }).catch((e) => ({ code: 1, stdout: "", stderr: String(e) }));
  if (f.code !== 0) return { ok: false, reason: "codex features list failed" };
  if (!/^image_generation\s+.*\btrue\s*$/m.test(f.stdout)) return { ok: false, reason: "codex image_generation feature is not enabled" };
  return { ok: true };
}

export function codexArgs(prompt: string, workdir: string): string[] {
  return [
    "exec",
    "--json",
    "--skip-git-repo-check",
    "--enable",
    "image_generation",
    "-s",
    "read-only",
    "-C",
    workdir,
    `${RULES}\n\n${prompt}`,
  ];
}

export async function findGeneratedImage(stdout: string, startedAtMs: number, d: CodexDeps): Promise<string | undefined> {
  const root = path.join(d.home, ".codex", "generated_images");
  const named: string[] = [];
  let threadId: string | undefined;
  for (const line of stdout.split("\n")) {
    if (!line.trim()) continue;
    try {
      const ev = JSON.parse(line) as Record<string, unknown>;
      if (ev.type === "thread.started" && typeof ev.thread_id === "string") threadId = ev.thread_id;
    } catch {
      /* not JSON: ignore */
    }
    for (const m of line.matchAll(/"([^"]+\.png)"/g)) named.push(m[1]);
  }
  // A thread id that is not one plain path segment could point the lookup elsewhere.
  if (!threadId || threadId !== path.basename(threadId) || threadId === "." || threadId === "..") return undefined;
  const dir = path.join(root, threadId);
  const fresh = (await d.listPngs(dir))
    .filter((x) => x.mtimeMs >= startedAtMs - 1000 && path.resolve(x.file).startsWith(dir + path.sep))
    .sort((a, b) => b.mtimeMs - a.mtimeMs)
    .map((x) => path.resolve(x.file));
  for (const f of named) if (path.isAbsolute(f) && fresh.includes(path.resolve(f))) return path.resolve(f);
  return fresh[0];
}

/** One image from Codex as a PNG buffer. Throws (and the caller falls back to the placeholder) on any failure. */
export async function generateWithCodex(prompt: string, d: CodexDeps, now: () => number = Date.now): Promise<Buffer> {
  const started = now();
  const r = await d.run(d.bin, codexArgs(prompt, d.workdir), { cwd: d.workdir, timeoutMs: d.timeoutMs });
  if (r.code !== 0) throw new Error(`codex exit ${r.code}: ${r.stderr.trim().slice(-300)}`);
  const file = await findGeneratedImage(r.stdout, started, d);
  if (!file) throw new Error("codex finished but no image was found in ~/.codex/generated_images");
  return d.readFile(file);
}

async function listPngsRecursive(dir: string): Promise<{ file: string; mtimeMs: number }[]> {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const out: { file: string; mtimeMs: number }[] = [];
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await listPngsRecursive(p)));
    else if (e.name.toLowerCase().endsWith(".png")) out.push({ file: p, mtimeMs: (await stat(p)).mtimeMs });
  }
  return out;
}

function runProcess(bin: string, args: string[], opts: { cwd: string; timeoutMs: number }): Promise<RunResult> {
  return new Promise((resolve) => {
    const child = spawn(bin, args, { cwd: opts.cwd, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      stderr += `\ntimed out after ${opts.timeoutMs} ms`;
      child.kill("SIGTERM");
    }, opts.timeoutMs);
    child.stdout.on("data", (b) => (stdout += b));
    child.stderr.on("data", (b) => (stderr += b));
    child.on("error", (e) => {
      clearTimeout(timer);
      resolve({ code: 127, stdout, stderr: String(e) });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code: code ?? 1, stdout, stderr });
    });
  });
}

/** Real system dependencies. CODEX_BIN overrides the binary (default ~/.local/bin/codex). */
export function nodeCodexDeps(env: Record<string, string | undefined>, workdir: string): CodexDeps {
  const home = os.homedir();
  return {
    bin: env.CODEX_BIN || path.join(home, ".local", "bin", "codex"),
    home,
    workdir,
    timeoutMs: Number(env.CODEX_IMAGE_TIMEOUT_MS || 10 * 60 * 1000),
    run: runProcess,
    listPngs: listPngsRecursive,
    readFile: (f) => readFile(f),
    exists: (f) => access(f).then(() => true, () => false),
  };
}
