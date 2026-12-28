// The weekly pipeline's rules (E3, E7), pure and shared by the site (run table, admin, webhook) and the dev-server
// job (web/scripts/content/weekly). No runtime imports, so Node's type stripping loads it as is.
//
// Two stages per mode and week:
//   stage 1 (Monday):   research → thesis PROPOSAL + outline proposal → "awaiting-approval"
//   (Yotam, in admin):  writes his thesis, ticks the claims he keeps → "approved" (or "rejected")
//   stage 2 (Thursday): evidence → draft in his voice → cite/fact check → cover → labels → a status: draft item
//                       → "draft-ready". Nothing is ever published by the pipeline.
import type { Mode } from "../schema";

export const PIPELINE_MODES = ["developer", "together", "philosopher"] as const satisfies readonly Mode[];
export type PipelineMode = (typeof PIPELINE_MODES)[number];
export type Stage = 1 | 2;

// ---- Hard caps (code, not config) -------------------------------------------------------------------------------
/** Pipeline runs per ISO week, all modes and stages, failed ones included: 3 modes × 2 stages + 2 retries/"run now". */
export const MAX_RUNS_PER_WEEK = 8;
/** Tokens per run (input + output + cache writes; cache reads are not counted). The job stops before the next step. */
export const TOKEN_BUDGET_PER_RUN = 1_500_000;
/** Second layer: each `claude -p` step gets --max-budget-usd of what is left of this. */
export const USD_BUDGET_PER_RUN = 6;
/** Wall clock per `claude -p` step; the process is killed after this. */
export const STEP_TIMEOUT_MS = 30 * 60_000;
/** A running run must heartbeat within this, or the next claim marks it failed (a crashed job). */
export const LEASE_MS = STEP_TIMEOUT_MS + 15 * 60_000;
export const SCHEDULE_TZ = "Asia/Jerusalem";
/** Monday 07:00 stage 1, Thursday 07:00 stage 2 (Jerusalem time), used by `--stage auto`; nothing runs on it by itself (ADR 0006). */
export const SCHEDULE: readonly { weekday: number; hour: number; stage: Stage }[] = [
  { weekday: 1, hour: 7, stage: 1 },
  { weekday: 4, hour: 7, stage: 2 },
];

// ---- Statuses and transitions -----------------------------------------------------------------------------------
export const RUN_STATUSES = ["running", "awaiting-approval", "approved", "rejected", "draft-ready", "failed", "over-budget"] as const;
export type RunStatus = (typeof RUN_STATUSES)[number];
export type Trigger = "schedule" | "manual" | "dry-run";

const TRANSITIONS: Record<Stage, Partial<Record<RunStatus, readonly RunStatus[]>>> = {
  1: { running: ["awaiting-approval", "failed", "over-budget"], "awaiting-approval": ["approved", "rejected"] },
  2: { running: ["draft-ready", "failed", "over-budget"] },
};

export function canTransition(stage: Stage, from: RunStatus, to: RunStatus): boolean {
  return TRANSITIONS[stage][from]?.includes(to) ?? false;
}

/** What the job may report at the end of a stage. */
export const finishStatuses = (stage: Stage): readonly RunStatus[] => TRANSITIONS[stage].running ?? [];

export const isPipelineMode = (m: unknown): m is PipelineMode => (PIPELINE_MODES as readonly unknown[]).includes(m);
export const isStage = (s: unknown): s is Stage => s === 1 || s === 2;
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// ---- Time --------------------------------------------------------------------------------------------------------
function zoned(d: Date, tz = SCHEDULE_TZ): { y: number; m: number; day: number; weekday: number; hour: number; offsetMin: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      hourCycle: "h23",
      weekday: "short",
      timeZoneName: "longOffset",
    })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
  const off = /GMT([+-])(\d{2}):?(\d{2})?/.exec(parts.timeZoneName ?? "");
  const offsetMin = off ? (off[1] === "-" ? -1 : 1) * (Number(off[2]) * 60 + Number(off[3] ?? 0)) : 0;
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday);
  return { y: Number(parts.year), m: Number(parts.month), day: Number(parts.day), weekday, hour: Number(parts.hour), offsetMin };
}

/** ISO week in Jerusalem time, e.g. "2026-W43". Stage 1 (Monday) and stage 2 (Thursday) share it. */
export function isoWeek(now: Date): string {
  const z = zoned(now);
  const d = new Date(Date.UTC(z.y, z.m - 1, z.day));
  const dow = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dow); // the Thursday of this week decides the year
  const yearStart = Date.UTC(d.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((d.getTime() - yearStart) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

/**
 * The stage a timer-started run does today (Jerusalem weekday): stage 1 Monday to Wednesday, stage 2 Thursday to
 * Sunday. Monday and Thursday are the scheduled days; the other days are catch-up after downtime (the timer is
 * Persistent=true). The run table's guards keep a catch-up from running a stage twice.
 */
export function scheduledStage(now: Date): Stage {
  const wd = zoned(now).weekday;
  return wd >= 1 && wd <= 3 ? 1 : 2;
}

// ---- Yotam's approval ----------------------------------------------------------------------------------------------
const UNCHECKED = /^\s*[-*] \[ \]/;
const CHECKED = /^\s*[-*] \[[xX]\]/;

/**
 * The outline that goes to the draft: claims he ticked (`- [x]`) stay, unticked claims (`- [ ]`) and their indented
 * continuation lines are cut, other lines (headings, notes) stay. At least one ticked claim is required.
 */
export function approvedOutline(text: string): { ok: true; outline: string; claims: number } | { ok: false; reason: "no-approved-claim" } {
  const out: string[] = [];
  let cutting = false;
  let claims = 0;
  for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
    if (UNCHECKED.test(line)) {
      cutting = true;
      continue;
    }
    if (cutting && /^\s+\S/.test(line) && !CHECKED.test(line)) continue;
    cutting = false;
    if (CHECKED.test(line)) claims++;
    out.push(line);
  }
  if (claims === 0) return { ok: false, reason: "no-approved-claim" };
  return { ok: true, outline: out.join("\n").trim() + "\n", claims };
}

/** thesis.md in the format /content thesis and `pipeline.mjs thesis-check` read. The text is his, verbatim. */
export function thesisFile(text: string, date: string): string {
  return `# Thesis (Yotam, verbatim, ${date})\n<!-- thesis:start -->\n${text.trim()}\n<!-- thesis:end -->\n`;
}

/** Limits on what Yotam's approval form and the job's report may carry. */
export const LIMITS = { thesis: 4_000, outline: 20_000, draft: 300_000, title: 300, error: 2_000 } as const;
