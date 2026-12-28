#!/usr/bin/env node
// E2 CLI: gather candidate sources for an accepted topic into content-runs/<slug>/sources.json.
//   node web/scripts/content/research/gather.mjs <topic-slug> [--only trove,sefaria,web,repo] [--dry-run]
// Read only everywhere: Trove (`trove --no-session`, personal account), Sefaria's public API, Exa (EXA_API_KEY
// from the environment; a stub when unset) and Yotam's public repos (`gh api`). Nothing is published and nothing
// is written anywhere but the run folder. Exit 0: written; 1: every adapter failed; 2: usage or topic error.
// Runs on Node >= 22.18 (type stripping loads the .ts modules).
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import { checkQuote, normalizeHebrew, sefariaTextFromResponse, sefariaUrl } from "../quote-check.ts";
import { gatherSources, mergeCaps } from "../../../src/lib/research/gather.ts";
import { resolveTopic, TopicError } from "../../../src/lib/research/topic.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const KINDS = ["trove", "sefaria", "web", "repo"];

function usage(msg) {
  if (msg) console.error(`error: ${msg}`);
  console.error("usage: node web/scripts/content/research/gather.mjs <topic-slug> [--only trove,sefaria,web,repo] [--dry-run]");
  process.exit(2);
}

const args = process.argv.slice(2);
const slug = args.find((a) => !a.startsWith("--"));
if (!slug) usage();
const dryRun = args.includes("--dry-run");
const onlyArg = args.find((a) => a.startsWith("--only"));
const onlyVal = onlyArg?.includes("=") ? onlyArg.split("=")[1] : onlyArg ? args[args.indexOf(onlyArg) + 1] : undefined;
const only = onlyVal ? onlyVal.split(",").map((s) => s.trim()).filter(Boolean) : undefined;
if (only?.some((k) => !KINDS.includes(k))) usage(`--only takes ${KINDS.join(",")}`);

const readIf = (p) => (fs.existsSync(p) ? fs.readFileSync(p, "utf8") : undefined);
const runDir = path.join(ROOT, "content-runs", slug);

let topic;
try {
  const yamlText = readIf(path.join(ROOT, "content/topics.yaml")) ?? readIf(path.join(ROOT, "web/content/topics.yaml"));
  const metaText = readIf(path.join(runDir, "meta.json"));
  topic = resolveTopic(slug, {
    topicsDoc: yamlText ? matter.engines.yaml.parse(yamlText) : undefined,
    meta: metaText ? JSON.parse(metaText) : undefined,
    idea: readIf(path.join(runDir, "idea.md")),
  });
} catch (e) {
  usage(e instanceof TopicError ? e.message : `cannot read the topic: ${e.message}`);
}

const caps = mergeCaps();
// Each CLI gets only the variables it needs (its own auth among them); the Exa key reaches neither.
const BASE_ENV = ["PATH", "HOME", "USER", "LANG", "LC_ALL", "TMPDIR", "XDG_CONFIG_HOME"];
const envFor = (cmd) =>
  Object.fromEntries(
    Object.entries(process.env).filter(
      ([k, v]) =>
        v !== undefined &&
        (BASE_ENV.includes(k) || (cmd === "gh" && /^(GH_|GITHUB_TOKEN$)/.test(k)) || (cmd === "trove" && /^TROVE_/.test(k))),
    ),
  );

const exec = (cmd, argv) =>
  new Promise((resolve) => {
    execFile(cmd, argv, { timeout: caps.timeoutMs, maxBuffer: 96 * 1024 * 1024, env: envFor(cmd) }, (err, stdout, stderr) => {
      resolve({ code: err ? (typeof err.code === "number" ? err.code : 1) : 0, stdout: String(stdout), stderr: String(stderr) });
    });
  });

const http = async (url, init = {}) => {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(caps.timeoutMs) });
  return { ok: res.ok, status: res.status, json: () => res.json() };
};

const file = await gatherSources(topic, {
  exec,
  http,
  env: { EXA_API_KEY: process.env.EXA_API_KEY, RESEARCH_GITHUB_OWNER: process.env.RESEARCH_GITHUB_OWNER },
  quotes: { checkQuote, normalizeHebrew, sefariaTextFromResponse, sefariaUrl },
  only,
});

const text = `${JSON.stringify(file, null, 2)}\n`;
if (dryRun) process.stdout.write(text);
else {
  fs.mkdirSync(runDir, { recursive: true });
  const out = path.join(runDir, "sources.json");
  fs.writeFileSync(`${out}.tmp`, text);
  fs.renameSync(`${out}.tmp`, out);
  console.log(`wrote ${path.relative(ROOT, out)}`);
}
for (const [k, r] of Object.entries(file.adapters)) {
  console.error(`${k.padEnd(8)} ${r.status.padEnd(7)} ${String(r.count).padStart(2)} source(s)${r.note ? `  ${r.note}` : ""}`);
}
const reports = Object.values(file.adapters);
process.exit(reports.length && reports.every((r) => r.status === "error") ? 1 : 0);
