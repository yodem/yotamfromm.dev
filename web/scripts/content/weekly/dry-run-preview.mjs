#!/usr/bin/env node
// Dry run of the weekly pipeline against a RUNNING preview site (E1, F308). The run rows are real rows in that site's run
// table, so they show in /admin/ai/runs; nothing else is real: the steps are the stub runner (no model, no network, no
// cost), write-draft runs with --dry-run into a temp folder (never web/content/items), and nothing goes to Trove
// (recordInTrove in weekly.mjs is not used here).
//
//   node web/scripts/content/weekly/dry-run-preview.mjs [--mode developer|together|philosopher] [--init]
//
//   env  SITE_URL           the preview's origin, default http://127.0.0.1:4400
//        ADMIN_GITHUB_ID    only for the stub sign-in the preview offers with E2E_STUB=1 (default 1001); used to approve stage 1
//   --init                  only create ~/.yotam-pipeline-secret (mode 600, random) if missing, then exit
//
// What it does: stage 1 for one mode (claim, stub research, stub proposal, "awaiting-approval") → approves the run the way
// the admin form does (POST /api/pipeline/admin/ with the page's CSRF token and a stub-admin session; the thesis is a text
// labelled [stub]) → stage 2 (claim, stub steps and the real deterministic gates, "draft-ready"). Re-running in the same
// ISO week is refused by the run table ("duplicate": one live stage 1 per mode and week), and every run counts against
// MAX_RUNS_PER_WEEK; use another --mode.
//
// The secret: ~/.yotam-pipeline-secret, generated here if missing, never printed. To restart the :4400 preview with it,
// the lead runs (from web/, with the preview's usual env, here shown for the stub review preview):
//   node web/scripts/content/weekly/dry-run-preview.mjs --init
//   PIPELINE_WEBHOOK_SECRET="$(cat ~/.yotam-pipeline-secret)" PIPELINE_LIVE= <the preview's usual env> npx next start -p 4400 -H 127.0.0.1
// and then:
//   SITE_URL=http://127.0.0.1:4400 node web/scripts/content/weekly/dry-run-preview.mjs --mode developer
// Without a stub sign-in (a real admin), stage 1 stays "awaiting-approval": approve it in /admin/ai/runs/<id>/ and run
// stage 2 with the real job (weekly.mjs run --stage 2 --mode <mode>). Re-running this script does not resume: it always
// starts with stage 1, which the run table refuses as a duplicate for the same mode and week (r10 review).
// Exit 0: both stages done   1: a stage failed or the site refused   2: usage
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { SIGNATURE_HEADER, signBody } from "../../../src/lib/pipeline-runs/signature.ts";
import { MAX_RUNS_PER_WEEK, PIPELINE_MODES, TOKEN_BUDGET_PER_RUN, USD_BUDGET_PER_RUN, isPipelineMode, isoWeek, thesisFile } from "../../../src/lib/pipeline-runs/stages.ts";
import { httpApi } from "./api.ts";
import { runStage } from "./job.ts";
import { stubRunner } from "./stub.ts";
import { pickTopic } from "./topics.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../..");
const SECRET_FILE = path.join(os.homedir(), ".yotam-pipeline-secret");
const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : dflt;
};

function secret() {
  if (!fs.existsSync(SECRET_FILE)) {
    fs.writeFileSync(SECRET_FILE, `${randomBytes(32).toString("hex")}\n`, { mode: 0o600 });
    console.log(`created ${SECRET_FILE} (mode 600)`);
  }
  fs.chmodSync(SECRET_FILE, 0o600);
  return fs.readFileSync(SECRET_FILE, "utf8").trim();
}

if (args.includes("--init")) {
  secret();
  process.exit(0);
}
const mode = opt("mode", "developer");
if (!isPipelineMode(mode)) {
  console.error(`usage: dry-run-preview.mjs [--mode ${PIPELINE_MODES.join("|")}] [--init]`);
  process.exit(2);
}
const site = (process.env.SITE_URL || "http://127.0.0.1:4400").replace(/\/+$/, "");
const key = secret();
const api = httpApi({ url: `${site}/api/pipeline/webhook/`, header: SIGNATURE_HEADER, sign: (body) => signBody(key, body) });

const abs = (p) => path.resolve(ROOT, p);
const jobFs = {
  mkdir: (d) => fs.mkdirSync(path.isAbsolute(d) ? d : abs(d), { recursive: true }),
  write: (f, t) => {
    const file = path.isAbsolute(f) ? f : abs(f);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, t);
  },
  read: (f) => {
    const file = path.isAbsolute(f) ? f : abs(f);
    return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
  },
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

const now = new Date();
const stamp = now.toISOString().replace(/\D/g, "").slice(0, 14);
const slug = `weekly-dry-run-${mode}-${stamp}`;
const runsDir = fs.mkdtempSync(path.join(os.tmpdir(), "weekly-dry-run-"));
const topic = { key: `dry-run:${mode}:${stamp}`, title: `[stub] dry run ${mode} ${stamp}`, mode, angle: "", priority: 1, slug, sources: [], order: 0 };
const deps = {
  api,
  fs: jobFs,
  cli,
  topics: [topic],
  pickTopic,
  week: isoWeek(now),
  trigger: "dry-run",
  caps: { tokenBudget: TOKEN_BUDGET_PER_RUN, usdBudget: USD_BUDGET_PER_RUN },
  dryRun: true,
  runsDir,
  previewBase: null,
  thesisFile,
  today: now.toISOString().slice(0, 10),
  log: (l) => console.log(`[dry-run ${isoWeek(now)}] ${l}`),
  runStep: stubRunner(jobFs, () => mode, now.toISOString().slice(0, 10), runsDir),
};
// No integrity guard: the guard watches the repo's items and code, which other work may change while this runs; the stub
// steps cannot change them, and write-draft is --dry-run.

/** Cookie jar of one: the stub sign-in's session. */
async function adminSession() {
  const uid = process.env.ADMIN_GITHUB_ID || "1001";
  const jar = new Map();
  const take = (res) => res.headers.getSetCookie().forEach((c) => jar.set(c.split("=")[0], c.split(";")[0]));
  const cookie = () => [...jar.values()].join("; ");
  const csrfRes = await fetch(`${site}/api/auth/csrf/`);
  take(csrfRes);
  const { csrfToken } = await csrfRes.json();
  const login = await fetch(`${site}/api/auth/callback/stub/`, {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", cookie: cookie() },
    body: new URLSearchParams({ csrfToken, userId: uid, callbackUrl: "/", json: "true" }),
  });
  take(login);
  const session = await (await fetch(`${site}/api/auth/session/`, { headers: { cookie: cookie() } })).json().catch(() => null);
  return session?.user ? cookie : null;
}

async function approve(runId) {
  const cookie = await adminSession().catch(() => null);
  if (!cookie) return false;
  const page = await fetch(`${site}/admin/ai/runs/${runId}/`, { headers: { cookie: cookie() } });
  const html = await page.text();
  const m = /name="csrf"[^>]*value="([0-9a-f]+)"/.exec(html) ?? /value="([0-9a-f]{64})"[^>]*name="csrf"/.exec(html);
  if (!m) return false;
  const outline = (deps.fs.read(`${runsDir}/${slug}/outline.md`) ?? "").replace(/^(\s*[-*]) \[ \]/gm, "$1 [x]");
  const res = await fetch(`${site}/api/pipeline/admin/`, {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", cookie: cookie(), origin: site },
    body: new URLSearchParams({ csrf: m[1], run: String(runId), intent: "approve", thesis: `[stub] dry-run thesis for ${slug}; Yotam writes the real one`, outline, return: "/admin/ai/runs/" }),
  });
  return res.status === 303 && /done=approved/.test(res.headers.get("location") ?? "");
}

const state = await api.state(deps.week).catch((e) => {
  console.error(`dry-run: the site refused or is unreachable (${e.message}); is PIPELINE_WEBHOOK_SECRET set on it?`);
  process.exit(1);
});
console.log(`site ${site}: ${state.count} of ${state.cap} (code says ${MAX_RUNS_PER_WEEK}) runs this week`);

const one = await runStage(1, [mode], deps);
console.log(JSON.stringify(one));
if (one[0]?.result !== "done" || !one[0].runId) process.exit(1);
if (!(await approve(one[0].runId))) {
  console.log(`dry-run: stage 1 is awaiting approval (run ${one[0].runId}); no stub sign-in here, so approve it in /admin/ai/runs/${one[0].runId}/ and run stage 2 yourself`);
  process.exit(0);
}
console.log(`dry-run: run ${one[0].runId} approved through the admin form`);
const two = await runStage(2, [mode], deps);
console.log(JSON.stringify(two));
process.exit(two[0]?.result === "done" ? 0 : 1);
