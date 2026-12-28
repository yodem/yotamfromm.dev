#!/usr/bin/env node
// G24: writes one weekly-run record to Yotam's personal Trove (the "AI content runs" chapter of the yotam-site
// project book), through the trove CLI with --no-session. See trove-record.README.md (the dev server needs the trove
// CLI signed in to his personal account: his step).
// From the repo root:
//   node web/scripts/content/weekly/trove-record.mjs <slug> --run <id> --mode <mode> --stage 1|2 --outcome <status>
//        [--topic <title>] [--link <url>] [--tokens <n>] [--date YYYY-MM-DD] [--dry-run]
// --dry-run prints the entry and writes nothing. TROVE_RECORD=off skips. TROVE_BIN overrides the binary.
// Exit 0: written, already there, or skipped (with the reason on stderr)   1: the write failed   2: usage
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { formatEntry, recordRun, sourcesFromRun, thesisFromRun, titleFromRun } from "../../../src/lib/pipeline-runs/trove.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MODES = new Set(["developer", "together", "philosopher"]);

function usage(msg) {
  if (msg) console.error(`error: ${msg}`);
  console.error("usage: trove-record.mjs <slug> --run <id> --mode <mode> --stage 1|2 --outcome <status> [--topic t] [--link url] [--tokens n] [--date d] [--dry-run]");
  process.exit(2);
}

const [slug, ...args] = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
if (!slug || !SLUG_RE.test(slug)) usage("a run slug is required");
const runId = Number(opt("run"));
const mode = opt("mode");
const stage = Number(opt("stage"));
const outcome = opt("outcome");
if (!Number.isInteger(runId) || runId <= 0) usage("--run <id>");
if (!MODES.has(mode)) usage("--mode developer|together|philosopher");
if (stage !== 1 && stage !== 2) usage("--stage 1|2");
if (!outcome || !/^[a-z-]{1,40}$/.test(outcome)) usage("--outcome <status>");
const date = opt("date") ?? new Date().toISOString().slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) usage("--date YYYY-MM-DD");
const link = opt("link");
if (link && !/^https?:\/\//.test(link)) usage("--link must be an http(s) URL");

const dir = path.join(ROOT, "content-runs", slug);
const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null);
const tokens = opt("tokens") === undefined ? undefined : Number(opt("tokens"));

const record = {
  runId,
  date,
  mode,
  stage,
  outcome,
  slug,
  topic: opt("topic") || titleFromRun(read, dir) || slug,
  sources: sourcesFromRun(read, dir),
  thesis: thesisFromRun(read, dir),
  link: link ?? null,
  ...(Number.isFinite(tokens) ? { tokens } : {}),
};

if (args.includes("--dry-run")) {
  process.stdout.write(formatEntry(record));
  process.exit(0);
}

const bin = process.env.TROVE_BIN || "trove";
const exec = (cliArgs) =>
  new Promise((resolve) => {
    // The trove CLI reads its own stored sign-in; it gets no site secret.
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => ["PATH", "HOME", "USER", "LANG", "TMPDIR", "XDG_CONFIG_HOME"].includes(k) || k.startsWith("TROVE_")));
    const child = spawn(bin, cliArgs, { stdio: ["ignore", "pipe", "pipe"], env });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => child.kill("SIGKILL"), 60_000);
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr = (stderr + d).slice(-4000)));
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code: code ?? 1, stdout, stderr });
    });
    child.on("error", (e) => {
      clearTimeout(timer);
      resolve({ code: 1, stdout, stderr: String(e.message) });
    });
  });

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "trove-record-"));
let n = 0;
const tempFile = async (text) => {
  const f = path.join(tmp, `entry-${n++}.md`);
  fs.writeFileSync(f, text, { mode: 0o600 });
  return f;
};

const result = await recordRun(record, { exec, tempFile, env: process.env });
fs.rmSync(tmp, { recursive: true, force: true });
const line = `trove-record run ${runId}: ${result.status}${"reason" in result ? ` (${result.reason})` : ""}`;
if (result.status === "failed") {
  console.error(line);
  process.exit(1);
}
(result.status === "skipped" ? console.error : console.log)(line);
