// The weekly job (E3), one stage for one or more modes, sequentially. Every dependency is injected (the site API,
// the step runner, the file system, the pipeline CLI), so the stage transitions and caps are unit-tested without a
// model, a network or a database. weekly.mjs wires the real ones.
//
//   stage 1: claim (topic) → idea.md → research → thesis PROPOSAL + outline proposal → finish "awaiting-approval"
//   stage 2: claim (gets his approved thesis + outline; refuses without them) → thesis.md + outline.md written by
//            code from his text → evidence → [verify-quotes] → [provider, voice-check] → draft → [cite-pass 0,
//            fact-check] → cite-check → image → label → [verify-quotes, cite-pass 1 --write, fact-check] → thesis.md
//            and outline.md re-written from his approved text → [thesis-check] → [write-draft --mode --slug]
//            (status: draft) → [publish-check] → finish "draft-ready" with a preview link
// [brackets] are the deterministic gates: the PARENT runs them through d.cli, never the model's Bash (security
// reviews of 2026-10-24: a model step that could run pipeline.mjs after editing it would run code with the parent's
// secrets). d.integrity is checked before every model step and every gate: a changed script, config or item aborts.
// Over the token budget → "over-budget" before the next step starts. Any error → "failed" (the site mails Yotam).
// A report the site does not acknowledge fails the run (and is re-sent as a short "failed" report).
import type { PipelineMode, RunStatus, Stage, Trigger } from "../../../src/lib/pipeline-runs/stages";
import type { StepResult } from "./claude";
import type { Topic } from "./topics";

export type ClaimReply =
  | {
      ok: true;
      run: { id: number; slug: string; topicTitle: string; mode: PipelineMode; stage: Stage };
      approved: { thesis: string | null; outline: string | null; approvedAt: string | null } | null;
    }
  | { ok: false; reason: string };

export interface JobApi {
  state(week: string): Promise<{ count: number; cap: number; usedTopics: string[] }>;
  claim(req: {
    week: string;
    mode: PipelineMode;
    stage: Stage;
    trigger: Trigger;
    topic?: { key: string; title: string; slug: string };
  }): Promise<ClaimReply>;
  heartbeat(runId: number, tokens: number): Promise<boolean>;
  finish(
    runId: number,
    report: {
      status: RunStatus;
      tokens: number;
      error?: string;
      proposal?: { thesis: string; outline: string };
      draft?: { title: string; path: string; markdown: string; previewUrl: string | null };
    },
  ): Promise<boolean>;
}

export interface JobFs {
  mkdir(dir: string): void;
  write(file: string, text: string): void;
  /** null when the file does not exist. */
  read(file: string): string | null;
}

export type StepRunner = (step: { name: string; slug: string; prompt: string; rules: string; budgetUsd: number }) => Promise<StepResult>;
/** `node web/scripts/content/pipeline.mjs <args>` from the repo root. */
export type PipelineCli = (args: string[]) => Promise<{ code: number; stdout: string; stderr: string }>;

export interface Caps {
  tokenBudget: number;
  usdBudget: number;
}

export interface JobDeps {
  api: JobApi;
  runStep: StepRunner;
  fs: JobFs;
  cli: PipelineCli;
  topics: Topic[];
  /** topics.ts pickTopic (injected like the rest). */
  pickTopic: (topics: Topic[], mode: PipelineMode, used: readonly string[]) => Topic | null;
  week: string;
  trigger: Trigger;
  caps: Caps;
  /** write-draft --dry-run: the item goes to content-runs/<slug>/item.preview.md, not web/content/items. */
  dryRun: boolean;
  /** Where run folders live: "content-runs" (what the /content commands use); the dry run passes a temp dir. */
  runsDir: string;
  /** PIPELINE_PREVIEW_URL: a draft-preview site (PREVIEW_DRAFTS=1) where the new item can be read. */
  previewBase: string | null;
  /** Thesis and helpers from stages.ts (passed in: no runtime import of a sibling .ts file). */
  thesisFile: (text: string, date: string) => string;
  today: string;
  log: (line: string) => void;
  /**
   * E2's deterministic source gathering (gather.mjs <slug> → content-runs/<slug>/sources.json), run by the parent
   * process before the research step, never through the model's tools. Absent in the dry run (stub steps only).
   * Exit 1 (every adapter failed) is logged and the run goes on with sources.md; exit 2 (topic or usage) fails it.
   */
  gather?: (slug: string) => Promise<{ code: number; stderr: string }>;
  /**
   * The integrity check (integrity.ts): null while the protected files (web/scripts/content, the libraries the CLI
   * loads, .claude, the items) are as they were when the job started, else what changed. Checked before every model
   * step and every gate, so an edited script never runs and a write outside the run folder aborts the run. `accept`
   * takes the job's own write (write-draft's item) into the baseline.
   */
  integrity?: { check: () => string | null; accept: () => void };
}

/** The webhook's body cap is 512 KiB (MAX_BODY_BYTES in pipeline-runs/signature.ts); a report stays well under it. */
export const MAX_REPORT_BYTES = 448 * 1024;
/** The webhook accepts at most this many characters of draft markdown (LIMITS.draft in pipeline-runs/stages.ts; a test keeps them equal). */
export const MAX_DRAFT_CHARS = 300_000;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Is this item file an earlier pipeline draft of this run? Frontmatter only, plain string comparison (no RegExp built
 * from the slug): status: draft, and source.kind: pipeline with source.ref: content-runs/<slug>.
 */
export function isPipelineDraftOf(text: string, slug: string): boolean {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!m) return false;
  const unq = (v: string) => v.trim().replace(/^(['"])(.*)\1$/, "$2");
  const lines = m[1].split(/\r?\n/);
  let status = "";
  let kind = "";
  let ref = "";
  let inSource = false;
  for (const line of lines) {
    if (/^\S/.test(line)) {
      inSource = line.trim() === "source:";
      const [k, ...rest] = line.split(":");
      if (k === "status") status = unq(rest.join(":"));
      continue;
    }
    if (!inSource) continue;
    const t = line.trim();
    const i = t.indexOf(":");
    if (i < 0) continue;
    const k = t.slice(0, i);
    const v = unq(t.slice(i + 1));
    if (k === "kind") kind = v;
    if (k === "ref") ref = v;
  }
  return status === "draft" && kind === "pipeline" && ref === `content-runs/${slug}`;
}

const utf8 = (s: string) => new TextEncoder().encode(s).length;

/** Cut a string to at most `max` UTF-8 bytes on a character boundary. */
function cutUtf8(s: string, max: number): string {
  if (utf8(s) <= max) return s;
  let lo = 0;
  let hi = s.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (utf8(s.slice(0, mid)) <= max) lo = mid;
    else hi = mid - 1;
  }
  let out = s.slice(0, lo);
  if (/[\ud800-\udbff]$/.test(out)) out = out.slice(0, -1);
  return out;
}

type Report = Parameters<JobApi["finish"]>[1];

/** The report as the webhook will receive it, bounded by UTF-8 bytes: an over-long draft is cut and says so. */
export function boundReport(runId: number, report: Report, max = MAX_REPORT_BYTES): Report {
  const size = (r: Report) => utf8(JSON.stringify({ action: "finish", runId, ...r }));
  if (!report.draft) return report;
  const tooLong = report.draft.markdown.length > MAX_DRAFT_CHARS;
  if (!tooLong && size(report) <= max) return report;
  if (tooLong) {
    let m = report.draft.markdown.slice(0, MAX_DRAFT_CHARS);
    if (/[\ud800-\udbff]$/.test(m)) m = m.slice(0, -1);
    report = { ...report, draft: { ...report.draft, markdown: m } };
    if (size(report) <= max) return { ...report, error: [report.error, "the draft was cut to fit the webhook's size cap; the full item is in the repo"].filter(Boolean).join("; ").slice(0, 1_000) };
  }
  if (!report.draft) return report;
  const note = "the draft was cut to fit the webhook's size cap; the full item is in the repo";
  const error = [report.error, note].filter(Boolean).join("; ").slice(0, 1_000);
  let markdown = report.draft.markdown;
  let out: Report = { ...report, error, draft: { ...report.draft, markdown: "" } };
  let room = max - size(out);
  while (room > 0) {
    markdown = cutUtf8(markdown, room);
    out = { ...out, draft: { ...report.draft, markdown } };
    const over = size(out) - max;
    if (over <= 0) return out;
    room -= over + 64; // JSON escapes (newlines, quotes) cost more than their bytes: shrink and retry
  }
  return { ...out, draft: { ...report.draft, markdown: "" } };
}

class ReportRejected extends Error {}

/** finish() with the byte bound, and a required acknowledgement. */
async function report(d: JobDeps, runId: number, r: Report): Promise<void> {
  const bounded = boundReport(runId, r);
  let ok = false;
  try {
    ok = await d.api.finish(runId, bounded);
  } catch (e) {
    throw new ReportRejected(`the site did not take the ${r.status} report: ${String((e as Error)?.message ?? e).slice(0, 300)}`);
  }
  if (!ok) throw new ReportRejected(`the site rejected the ${r.status} report`);
}

export type ModeOutcome = { mode: PipelineMode; result: "done" | "skipped" | "refused" | "failed" | "over-budget"; detail: string; runId?: number; slug?: string };

/** The research step: reads sources.json (gathered by code just before, see JobDeps.gather) and writes sources.md. */
export const RESEARCH_PROMPT = (slug: string) => `/content sources ${slug}`;

export const PROPOSAL_PROMPT = (slug: string, mode: PipelineMode) =>
  [
    `Weekly stage 1 for content-runs/${slug}/ (mode: ${mode}). Read idea.md, meta.json, sources.md (and sources.json if present)`,
    `and voice/${mode}.md. Then write two files and nothing else:`,
    `1. content-runs/${slug}/thesis.proposed.md: ONE proposed thesis sentence in Hebrew, under the heading`,
    `   "# הצעת תזה (לא של יותם)". It is only a starting point: Yotam writes the real thesis in his own words.`,
    `   Never write thesis.md.`,
    `2. content-runs/${slug}/outline.md: follow step 1 of .claude/skills/content/phases/outline.md. Every claim is "- [ ]"`,
    `   (Yotam ticks the ones he keeps), with its evidence ids or "(needs source)".`,
  ].join("\n");

/** Every stage-2 step: the job has already run the command's pipeline.mjs gates, and runs them again after. */
const GATES_RUN = "The weekly job runs every pipeline.mjs command of this step itself; skip each instruction to run one.";
const STAGE2_STEPS = {
  evidence: {
    name: "evidence",
    prompt: (s: string) => `/content evidence ${s}`,
    rules: `${GATES_RUN} Write evidence.json (and repos.json for facts) and stop: the job verifies every quote after this step.`,
  },
  draft: {
    name: "draft",
    prompt: (s: string) => `/content draft ${s}`,
    rules: [
      GATES_RUN,
      "The gates passed: the provider is claude, the voice profile is real, the outline is approved and thesis.md holds his thesis.",
      "Stop after writing draft.md: skip the section 'Hand over as a draft item'. The weekly job hands over.",
    ].join(" "),
  },
  citeCheck: {
    name: "cite-check",
    prompt: (s: string) => `/content cite-check ${s}`,
    rules: [
      GATES_RUN,
      "Its results are in the run folder: cite-pass.json (attempt 0: the paragraphs to rewrite, 0-based) and fact-check.json",
      "(unverified numbers). Rewrite each listed paragraph of draft.md once, write cite-report.json, and stop. The job",
      "re-verifies and marks what still fails [NEEDS REVIEW]; there is no second attempt.",
    ].join(" "),
  },
  image: { name: "image", prompt: (s: string) => `/content image ${s}`, rules: GATES_RUN },
  label: { name: "label", prompt: (s: string) => `/content label ${s}`, rules: GATES_RUN },
} as const;

const ITEM_PATH: Record<PipelineMode, (type: string, slug: string) => string> = {
  developer: (t, s) => (t === "project" ? `/developer/projects/${s}/` : `/developer/blog/${s}/`),
  together: (_t, s) => `/together/posts/${s}/`,
  philosopher: (t, s) => (t === "article" ? `/philosopher/articles/${s}/` : `/philosopher/posts/${s}/`),
};

class OverBudget extends Error {}

function ideaFile(t: Topic): string {
  return [
    `# ${t.title}`,
    "",
    `- mode: ${t.mode}`,
    `- angle: ${t.angle || "(none given)"}`,
    `- from: the topic backlog (accepted by Yotam), picked by the weekly run`,
    ...(t.sources.length ? ["", "## Sources already found", ...t.sources.map((s) => `- ${s}`)] : []),
    "",
  ].join("\n");
}

export async function runStage(stage: Stage, modes: readonly PipelineMode[], d: JobDeps): Promise<ModeOutcome[]> {
  const out: ModeOutcome[] = [];
  for (const mode of modes) {
    const o = stage === 1 ? await stageOne(mode, d) : await stageTwo(mode, d);
    d.log(`stage ${stage} ${mode}: ${o.result} ${o.detail}`);
    out.push(o);
    if (o.result === "refused" && (o.detail === "busy" || o.detail === "cap")) break; // nothing later can run either
  }
  return out;
}

/** Runs the steps under the run's caps; returns the tokens used. Throws OverBudget before a step that cannot start. */
async function steps(runId: number, slug: string, list: readonly { name: string; prompt: string; rules?: string }[], d: JobDeps, used = { tokens: 0, usd: 0 }) {
  for (const s of list) {
    if (used.tokens >= d.caps.tokenBudget || used.usd >= d.caps.usdBudget) throw new OverBudget(`before ${s.name}: ${used.tokens} tokens`);
    guard(d, `before ${s.name}`);
    const r = await d.runStep({ name: s.name, slug, prompt: s.prompt, rules: s.rules ?? "", budgetUsd: d.caps.usdBudget - used.usd });
    used.tokens += r.tokens;
    used.usd += r.costUsd;
    if (!r.ok) throw new Error(`step ${s.name}: ${r.error ?? "failed"}`);
    if (!(await d.api.heartbeat(runId, used.tokens))) throw new Error(`lease lost after ${s.name}`);
  }
  return used;
}

/** Abort when a protected file changed since the job started (an edited script must never run). */
function guard(d: JobDeps, where: string): void {
  const changed = d.integrity?.check() ?? null;
  if (changed) throw new Error(`integrity ${where}: ${changed.slice(0, 300)}`);
}

/** A gate, run by the parent, after the integrity check. */
async function gate(d: JobDeps, args: string[]) {
  guard(d, `before ${args[0]}`);
  return d.cli(args);
}

async function settle(runId: number, err: unknown, used: { tokens: number }, d: JobDeps, mode: PipelineMode): Promise<ModeOutcome> {
  const over = err instanceof OverBudget;
  const msg = String((err as Error)?.message ?? err).slice(0, 1_000);
  // A rejected report is surfaced as a short failure the site can take (the run never ends silently "running").
  const ok = await d.api.finish(runId, { status: over ? "over-budget" : "failed", tokens: used.tokens, error: msg }).catch(() => false);
  if (!ok) d.log(`run ${runId}: the site did not acknowledge the ${over ? "over-budget" : "failed"} report`);
  return { mode, result: over ? "over-budget" : "failed", detail: msg, runId };
}

async function stageOne(mode: PipelineMode, d: JobDeps): Promise<ModeOutcome> {
  const state = await d.api.state(d.week);
  const pick = d.pickTopic(d.topics, mode, state.usedTopics);
  if (!pick) return { mode, result: "skipped", detail: "no accepted topic left" };
  const c = await d.api.claim({ week: d.week, mode, stage: 1, trigger: d.trigger, topic: { key: pick.key, title: pick.title, slug: pick.slug } });
  if (!c.ok) return { mode, result: "refused", detail: c.reason };
  const { id, slug } = c.run;
  const dir = `${d.runsDir}/${slug}`;
  const used = { tokens: 0, usd: 0 };
  try {
    d.fs.mkdir(dir);
    if (d.fs.read(`${dir}/idea.md`) === null) d.fs.write(`${dir}/idea.md`, ideaFile(pick));
    // What /content ideate would write (the job replaces ideate: the topic comes from his accepted backlog).
    if (d.fs.read(`${dir}/meta.json`) === null) {
      const meta = { mode, type: "post", slug, title: pick.title, category: "", tags: [], publishedAt: d.today, run: `content-runs/${slug}` };
      d.fs.write(`${dir}/meta.json`, `${JSON.stringify(meta, null, 2)}\n`);
    }
    if (!SLUG.test(slug)) throw new Error(`bad slug from the site: "${slug}"`);
    if (d.gather) {
      guard(d, "before gather");
      const g = await d.gather(slug);
      if (g.code === 2) throw new Error(`gather: ${g.stderr.trim().slice(0, 300) || "topic or usage error"}`);
      if (g.code !== 0) d.log(`gather ${slug}: every source adapter failed; research goes on without sources.json`);
    }
    await steps(id, slug, [{ name: "research", prompt: RESEARCH_PROMPT(slug) }, { name: "proposal", prompt: PROPOSAL_PROMPT(slug, mode) }], d, used);
    const thesis = d.fs.read(`${dir}/thesis.proposed.md`);
    const outline = d.fs.read(`${dir}/outline.md`);
    if (!thesis?.trim() || !outline?.trim()) throw new Error("the proposal step wrote no thesis.proposed.md or outline.md");
    if (d.fs.read(`${dir}/thesis.md`) !== null) throw new Error("thesis.md exists: the model must never write the thesis");
    guard(d, "before the proposal report");
    await report(d, id, { status: "awaiting-approval", tokens: used.tokens, proposal: { thesis: thesis.trim(), outline: outline.trim() } });
    return { mode, result: "done", detail: `run ${id} awaits approval`, runId: id, slug };
  } catch (err) {
    return settle(id, err, used, d, mode);
  }
}

const citationsFor = (mode: PipelineMode) => mode !== "developer";
const factsFor = (mode: PipelineMode) => mode !== "philosopher";

/** verify-quotes, run by the parent: it (re)writes quote-results.json from evidence.json. */
async function verifyQuotes(dir: string, d: JobDeps): Promise<void> {
  if (d.fs.read(`${dir}/evidence.json`) === null) throw new Error("the evidence step wrote no evidence.json");
  const r = await gate(d, ["verify-quotes", `${dir}/evidence.json`, `${dir}/quote-results.json`]);
  if (r.code === 2) throw new Error(`verify-quotes: ${r.stderr.trim().slice(0, 300)}`);
  if (d.fs.read(`${dir}/quote-results.json`) === null) throw new Error("verify-quotes wrote no quote-results.json");
}

/** /content draft's gates, run by the parent before the draft step: provider claude, a real voice profile. */
async function draftGates(mode: PipelineMode, d: JobDeps): Promise<void> {
  const p = await gate(d, ["provider"]);
  if (p.code !== 0 || p.stdout.trim() !== "claude") throw new Error(`provider gate: ${(p.stderr || p.stdout).trim().slice(0, 200)}`);
  const v = await gate(d, ["voice-check", mode]);
  if (v.code !== 0) throw new Error(`voice-check ${mode}: the voice file is no full copy of the voice book; run pipeline.mjs voice-pull`);
}

/** The checks the cite-check step works from: cite-pass attempt 0 and fact-check, written by the parent. */
async function preCiteCheck(mode: PipelineMode, dir: string, d: JobDeps): Promise<void> {
  if (citationsFor(mode)) {
    await verifyQuotes(dir, d);
    const r = await gate(d, ["cite-pass", `${dir}/draft.md`, `${dir}/quote-results.json`, "0"]);
    if (r.code === 2) throw new Error(`cite-pass: ${r.stderr.trim().slice(0, 300)}`);
    d.fs.write(`${dir}/cite-pass.json`, r.stdout.trim() ? `${r.stdout.trim()}\n` : "{}\n");
  }
  if (factsFor(mode)) {
    const repos = d.fs.read(`${dir}/repos.json`) !== null ? [`${dir}/repos.json`] : [];
    const r = await gate(d, ["fact-check", `${dir}/draft.md`, ...repos]);
    d.fs.write(`${dir}/fact-check.json`, r.stdout.trim() ? `${r.stdout.trim()}\n` : "{}\n");
  }
}

/**
 * The gates after /content cite-check, run by the parent (checksFor in cite-pass.ts): quotes are verified again
 * (quote-results.json is the parent's, never the model's), cite-pass attempt 1 --write marks what still fails
 * [NEEDS REVIEW], and fact-check runs on the draft. A failing verdict does not stop the hand-over; it is recorded in
 * weekly-checks.json and on the run. Returns the notes for the run.
 */
async function gates(mode: PipelineMode, dir: string, d: JobDeps): Promise<string[]> {
  const notes: string[] = [];
  const verdict: Record<string, string> = {};
  if (citationsFor(mode)) {
    await verifyQuotes(dir, d);
    const r = await gate(d, ["cite-pass", `${dir}/draft.md`, `${dir}/quote-results.json`, "1", "--write"]);
    if (r.code === 2) throw new Error(`cite-pass: ${r.stderr.trim().slice(0, 300)}`);
    verdict.citations = r.code === 0 ? "ok" : "needs-review";
    if (r.code !== 0) notes.push("citations: paragraphs need review");
  }
  if (factsFor(mode)) {
    const repos = d.fs.read(`${dir}/repos.json`) !== null ? [`${dir}/repos.json`] : [];
    const r = await gate(d, ["fact-check", `${dir}/draft.md`, ...repos]);
    verdict.facts = r.code === 0 ? "ok" : "unverified";
    if (r.code !== 0) notes.push("facts: unverified numbers");
  }
  d.fs.write(`${dir}/weekly-checks.json`, `${JSON.stringify(verdict, null, 2)}\n`);
  return notes;
}

async function stageTwo(mode: PipelineMode, d: JobDeps): Promise<ModeOutcome> {
  const c = await d.api.claim({ week: d.week, mode, stage: 2, trigger: d.trigger });
  if (!c.ok) return { mode, result: c.reason === "no-approved-outline" ? "skipped" : "refused", detail: c.reason };
  const { id, slug } = c.run;
  const dir = `${d.runsDir}/${slug}`;
  const used = { tokens: 0, usd: 0 };
  try {
    const thesis = c.approved?.thesis?.trim();
    const outline = c.approved?.outline?.trim();
    if (!thesis || !outline) throw new Error("no approved thesis and outline: the draft never starts without his thesis");
    if (!SLUG.test(slug)) throw new Error(`bad slug from the site: "${slug}"`);
    // His approved text, kept in memory: the files in the run folder are only copies the model can read (and could
    // overwrite), so they are compared and re-written from these right before thesis-check (TOCTOU, review 2).
    const thesisText = d.thesisFile(thesis, (c.approved?.approvedAt ?? d.today).slice(0, 10));
    const outlineText = `${outline}\n`;
    d.fs.mkdir(dir);
    d.fs.write(`${dir}/thesis.md`, thesisText);
    d.fs.write(`${dir}/outline.md`, outlineText);
    const run = (s: { name: string; prompt: (slug: string) => string; rules: string }) =>
      steps(id, slug, [{ name: s.name, prompt: s.prompt(slug), rules: s.rules }], d, used);

    await run(STAGE2_STEPS.evidence);
    if (citationsFor(mode)) await verifyQuotes(dir, d);
    await draftGates(mode, d);
    await run(STAGE2_STEPS.draft);
    if (!d.fs.read(`${dir}/draft.md`)?.trim()) throw new Error("the draft step wrote no draft.md");
    await preCiteCheck(mode, dir, d);
    await run(STAGE2_STEPS.citeCheck);
    await run(STAGE2_STEPS.image);
    await run(STAGE2_STEPS.label);
    const checks = await gates(mode, dir, d);

    const draft = d.fs.read(`${dir}/draft.md`);
    if (!draft?.trim()) throw new Error("the draft step wrote no draft.md");
    d.fs.write(`${dir}/body.md`, draft);
    d.fs.write(`${dir}/handed-over.md`, draft);
    if (d.fs.read(`${dir}/thesis.md`) !== thesisText) throw new Error("thesis.md was changed during the run: only his approved thesis counts");
    if (d.fs.read(`${dir}/outline.md`) !== outlineText) throw new Error("outline.md was changed during the run: only his approved outline counts");
    d.fs.write(`${dir}/thesis.md`, thesisText);
    d.fs.write(`${dir}/outline.md`, outlineText);
    const thesisCheck = await gate(d, ["thesis-check", `${dir}/thesis.md`, `${dir}/body.md`]);
    if (thesisCheck.code !== 0) throw new Error("thesis-check: his thesis is not in the draft verbatim");

    // Never replace one of his items: only an earlier pipeline draft of this same run may be overwritten. write-draft
    // gets mode and slug from code (never from meta.json, which the model can write) and checks the same again.
    const itemPath = `web/content/items/${mode}/${slug}.md`;
    const existing = d.fs.read(itemPath);
    const ours = existing !== null && isPipelineDraftOf(existing, slug);
    if (existing !== null && !ours) throw new Error(`item exists: ${itemPath} is not an earlier draft of this run`);
    const write = await gate(d, ["write-draft", `${dir}/meta.json`, `${dir}/body.md`, "--mode", mode, "--slug", slug, ...(d.dryRun ? ["--dry-run"] : ours ? ["--overwrite"] : [])]);
    if (write.code !== 0) throw new Error(`write-draft: ${write.stderr.trim().slice(0, 500)}`);
    if (!d.dryRun && !write.stdout.includes(`wrote ${itemPath} `)) throw new Error(`write-draft wrote somewhere other than ${itemPath}`);
    if (!d.dryRun) d.integrity?.accept(); // the item is the job's own write, made after every model step

    const meta = JSON.parse(d.fs.read(`${dir}/meta.json`) ?? "{}") as { title?: string; type?: string };
    let markdown: string;
    if (d.dryRun) {
      markdown = write.stdout.replace(/^would write [^\n]*\n\n/, "");
      d.fs.write(`${dir}/item.preview.md`, markdown);
    } else {
      markdown = d.fs.read(itemPath) ?? "";
      if (!isPipelineDraftOf(markdown, slug)) throw new Error(`${itemPath} is not this run's pipeline draft after write-draft`);
      const pc = await gate(d, ["publish-check", slug]);
      d.fs.write(`${dir}/publish-check.txt`, `${pc.stdout}${pc.stderr}`);
    }
    if (!/^status: draft$/m.test(markdown)) throw new Error("the written item is not status: draft");
    const previewUrl = d.previewBase && !d.dryRun ? `${d.previewBase.replace(/\/+$/, "")}${ITEM_PATH[mode](meta.type ?? "post", slug)}` : null;
    await report(d, id, {
      status: "draft-ready",
      tokens: used.tokens,
      ...(checks.length ? { error: `checks: ${checks.join("; ")}`.slice(0, 1_000) } : {}),
      draft: { title: String(meta.title ?? c.run.topicTitle).slice(0, 300), path: itemPath, markdown, previewUrl },
    });
    return { mode, result: "done", detail: `run ${id} draft ready: ${itemPath}${d.dryRun ? " (dry run, not written)" : ""}`, runId: id, slug: c.run.slug };
  } catch (err) {
    return settle(id, err, used, d, mode);
  }
}
