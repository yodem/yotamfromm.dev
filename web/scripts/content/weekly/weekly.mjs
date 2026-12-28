#!/usr/bin/env node
// The weekly content job (E3, E7). Nothing schedules it: its timer was removed (docs/adr/0006); it runs only when
// started by hand. Node >= 22.18 (type stripping loads the .ts modules). From the repo root:
//   node web/scripts/content/weekly/weekly.mjs run [--stage 1|2|auto] [--mode <mode>|all] [--trigger schedule|manual]
//   node web/scripts/content/weekly/weekly.mjs dry-run      stub steps, in-memory run table, both stages, all modes;
//                                                           nothing is written to web/content/items, nothing published
//   node web/scripts/content/weekly/weekly.mjs alert <text> a failure mail through the site
// Exit 0: done (also when a mode was skipped or refused by a cap)   1: a run failed or the site is unreachable   2: usage
// Env (read only; the job never writes or prints them): PIPELINE_WEBHOOK_URL (the site's /api/pipeline/webhook),
// PIPELINE_WEBHOOK_SECRET, PIPELINE_PREVIEW_URL (optional draft-preview site), WEEKLY_CLAUDE=stub (no model),
// WEEKLY_LOCK (lock file path). The webhook secret is read once and deleted from process.env, so no process the job
// spawns (claude steps, gates, gathering) inherits it; the claude steps also cannot read /proc (claude.ts).
// A real run refuses to start when the pipeline's code is not committed (gitDirty), and every model step and gate is
// preceded by the integrity check (integrity.ts): a changed script, command, library or item aborts the run.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import { SIGNATURE_HEADER, signBody } from "../../../src/lib/pipeline-runs/signature.ts";
import {
  MAX_RUNS_PER_WEEK,
  PIPELINE_MODES,
  STEP_TIMEOUT_MS,
  TOKEN_BUDGET_PER_RUN,
  USD_BUDGET_PER_RUN,
  isPipelineMode,
  isoWeek,
  scheduledStage,
  thesisFile,
} from "../../../src/lib/pipeline-runs/stages.ts";
import { httpApi, memoryApi } from "./api.ts";
import { runClaudeStep } from "./claude.ts";
import { runStage } from "./job.ts";
import { gitDirty, integrityGuard, takeSecret } from "./integrity.ts";
import { acquireLock } from "./lock.ts";
import { stubRunner } from "./stub.ts";
import { normalizeTopics, pickTopic } from "./topics.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
/** The E1 backlog. The plan names content/topics.yaml; web/content/ is checked first in case E1 puts it there. */
export const TOPICS_PATHS = ["web/content/topics.yaml", "content/topics.yaml"];
const LOCK = process.env.WEEKLY_LOCK || path.join(os.tmpdir(), "yotam-site-weekly.lock");
const LOCK_STALE_MS = 6 * 60 * 60_000;

function usage(msg) {
  if (msg) console.error(`error: ${msg}`);
  console.error("usage: weekly.mjs run [--stage 1|2|auto] [--mode <mode>|all] [--trigger schedule|manual] | dry-run | alert <text>");
  process.exit(2);
}

const [cmd, ...args] = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : dflt;
};

const abs = (p) => path.resolve(ROOT, p);
const jobFs = {
  mkdir: (d) => fs.mkdirSync(abs(d), { recursive: true }),
  write: (f, t) => {
    fs.mkdirSync(path.dirname(abs(f)), { recursive: true });
    fs.writeFileSync(abs(f), t);
  },
  read: (f) => (fs.existsSync(abs(f)) ? fs.readFileSync(abs(f), "utf8") : null),
};

const cli = (cliArgs) =>
  new Promise((resolve) => {
    const child = spawn(process.execPath, [abs("web/scripts/content/pipeline.mjs"), ...cliArgs], { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("close", (code) => resolve({ code: code ?? 1, stdout, stderr }));
    child.on("error", (e) => resolve({ code: 1, stdout, stderr: String(e.message) }));
  });

// E2 gathering, run by this (parent) process, not by the model: node web/scripts/content/research/gather.mjs <slug>.
const gather = (slug) =>
  new Promise((resolve) => {
    const child = spawn(process.execPath, [abs("web/scripts/content/research/gather.mjs"), slug], { cwd: ROOT, stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (d) => (stderr += d));
    child.on("close", (code) => resolve({ code: code ?? 1, stderr }));
    child.on("error", (e) => resolve({ code: 1, stderr: String(e.message) }));
  });

function readTopics(week) {
  const parse = matter.engines?.yaml?.parse ?? ((s) => matter(`---\n${s}\n---\n`).data);
  for (const p of TOPICS_PATHS) {
    if (fs.existsSync(abs(p))) return normalizeTopics(parse(fs.readFileSync(abs(p), "utf8")), week);
  }
  console.error(`weekly: no topic backlog at ${TOPICS_PATHS.join(" or ")}; nothing to pick`);
  return [];
}

function siteApi() {
  const url = process.env.PIPELINE_WEBHOOK_URL;
  const secret = takeSecret(process.env, "PIPELINE_WEBHOOK_SECRET");
  if (!url || !secret) {
    console.error("weekly: PIPELINE_WEBHOOK_URL and PIPELINE_WEBHOOK_SECRET must be set (EnvironmentFile); use dry-run to test without them");
    process.exit(1);
  }
  return httpApi({ url, header: SIGNATURE_HEADER, sign: (body) => signBody(secret, body) });
}

function baseDeps(now, extra) {
  const week = isoWeek(now);
  return {
    fs: jobFs,
    cli,
    topics: readTopics(week),
    pickTopic,
    week,
    caps: { tokenBudget: TOKEN_BUDGET_PER_RUN, usdBudget: USD_BUDGET_PER_RUN },
    previewBase: process.env.PIPELINE_PREVIEW_URL || null,
    thesisFile,
    runsDir: "content-runs",
    today: now.toISOString().slice(0, 10),
    log: (l) => console.log(`[weekly ${week}] ${l}`),
    ...extra,
  };
}

function realRunner(today) {
  if (process.env.WEEKLY_CLAUDE === "stub") return stubRunner(jobFs, () => "", today);
  return (s) => runClaudeStep({ prompt: s.prompt, rules: s.rules, slug: s.slug, cwd: ROOT, budgetUsd: Math.max(0.01, s.budgetUsd), timeoutMs: STEP_TIMEOUT_MS });
}

async function withLock(what, fn) {
  const lock = acquireLock(LOCK, what, LOCK_STALE_MS);
  if (!lock.ok) {
    console.log(`weekly: another run holds ${LOCK} (${lock.holder ? `pid ${lock.holder.pid} since ${lock.holder.at}` : "unreadable"}); not starting`);
    process.exitCode = 0;
    return;
  }
  const release = () => lock.release();
  process.on("exit", release);
  for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => (release(), process.exit(1)));
  try {
    await fn();
  } finally {
    release();
  }
}

/**
 * G24: one dated record per run in Yotam's personal Trove (trove-record.mjs, --no-session). Called by the parent after a
 * real stage, never from a model step. A failed record only logs; it never fails the run (Trove is a record, not a gate).
 */
async function recordInTrove(stage, outcomes) {
  if (process.env.TROVE_RECORD === "off") return;
  let site = "";
  try {
    site = new URL(process.env.PIPELINE_WEBHOOK_URL || "").origin;
  } catch {
    /* no site URL: the record goes without a link */
  }
  for (const o of outcomes) {
    if (!o.runId || !o.slug) continue;
    const outcome = o.result === "done" ? (stage === 1 ? "awaiting-approval" : "draft-ready") : o.result;
    const args = [abs("web/scripts/content/weekly/trove-record.mjs"), o.slug, "--run", String(o.runId), "--mode", o.mode, "--stage", String(stage), "--outcome", outcome];
    if (site) args.push("--link", `${site}/admin/ai/runs/${o.runId}/`);
    await new Promise((resolve) => {
      const child = spawn(process.execPath, args, { cwd: ROOT, stdio: ["ignore", "ignore", "pipe"], env: { PATH: process.env.PATH, HOME: process.env.HOME, LANG: process.env.LANG } });
      let err = "";
      child.stderr.on("data", (b) => (err += b));
      child.on("error", (e) => { console.error(`[weekly] trove record for run ${o.runId} failed: ${e.message}`); resolve(); });
      child.on("close", (code) => {
        if (code !== 0) console.error(`[weekly] trove record for run ${o.runId} exited ${code}: ${err.slice(0, 300)}`);
        resolve();
      });
    });
  }
}

const failed = (outcomes) => outcomes.some((o) => o.result === "failed" || o.result === "over-budget");

switch (cmd) {
  case "run": {
    const now = new Date();
    const s = opt("stage", "auto");
    const stage = s === "auto" ? scheduledStage(now) : Number(s);
    if (stage !== 1 && stage !== 2) usage(`bad --stage ${s}`);
    const m = opt("mode", "all");
    if (m !== "all" && !isPipelineMode(m)) usage(`bad --mode ${m}`);
    const trigger = opt("trigger", "schedule");
    if (trigger !== "schedule" && trigger !== "manual") usage(`bad --trigger ${trigger}`);
    await withLock(`stage ${stage}`, async () => {
      const api = siteApi(); // takes the secret out of process.env before anything is spawned
      const dirty = gitDirty(ROOT);
      if (dirty) {
        console.error(`weekly: the pipeline's code is not the committed code (${dirty}); refusing to run`);
        process.exitCode = 1;
        return;
      }
      const d = baseDeps(now, { api, runStep: realRunner(now.toISOString().slice(0, 10)), trigger, dryRun: false, gather, integrity: integrityGuard(ROOT) });
      const outcomes = await runStage(stage, m === "all" ? PIPELINE_MODES : [m], d);
      await recordInTrove(stage, outcomes).catch((e) => console.error(`[weekly] trove record failed: ${e.message}`));
      if (failed(outcomes)) process.exitCode = 1;
    });
    break;
  }
  case "dry-run": {
    const now = new Date();
    await withLock("dry-run", async () => {
      const mem = memoryApi(MAX_RUNS_PER_WEEK);
      const slugMode = new Map();
      const topics = PIPELINE_MODES.map((mode, i) => ({
        key: `dry-run:${mode}`,
        title: `[stub] dry run ${mode}`,
        mode,
        angle: "",
        priority: 1,
        slug: `weekly-dry-run-${mode}`,
        sources: [],
        order: i,
      }));
      topics.forEach((t) => slugMode.set(t.slug, t.mode));
      const today = now.toISOString().slice(0, 10);
      const runsDir = fs.mkdtempSync(path.join(os.tmpdir(), "weekly-dry-run-"));
      const runStep = stubRunner(jobFs, (slug) => slugMode.get(slug) ?? "", today, runsDir);
      const d = baseDeps(now, { api: mem.api, runStep, trigger: "dry-run", dryRun: true, runsDir, integrity: integrityGuard(ROOT) });
      console.log(`[weekly] dry run: run folders in ${runsDir}`);
      d.topics = topics;
      const one = await runStage(1, PIPELINE_MODES, d);
      mem.approveAll((r) => `[stub] dry-run thesis for ${r.slug}; Yotam writes the real one`);
      const two = await runStage(2, PIPELINE_MODES, d);
      console.log(JSON.stringify({ stage1: one, stage2: two }, null, 2));
      if (failed([...one, ...two]) || two.filter((o) => o.result === "done").length !== PIPELINE_MODES.length) process.exitCode = 1;
    });
    break;
  }
  case "alert": {
    const detail = args.join(" ").slice(0, 1_000) || "the weekly job failed (see the output of that run)";
    const url = process.env.PIPELINE_WEBHOOK_URL;
    const secret = takeSecret(process.env, "PIPELINE_WEBHOOK_SECRET");
    if (!url || !secret) {
      console.error("weekly alert: not configured; the failure is only in the journal");
      process.exit(1);
    }
    const body = JSON.stringify({ action: "alert", detail });
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json", [SIGNATURE_HEADER]: signBody(secret, body) }, body }).catch(() => null);
    if (!res?.ok) process.exit(1);
    break;
  }
  default:
    usage(cmd ? `unknown command "${cmd}"` : undefined);
}
