// G24: one content "loop" = a stage-1 run (research → thesis proposal → outline, then his approval) plus the stage-2
// run that grew from it (draft → checks → cover → publish approval). Pure: the page passes the runs (from the run
// table) and, where the run folder is readable (the dev server or a local run), the names of the files in it.
import type { RunStatus, Stage } from "@/lib/pipeline-runs/stages";

export const LOOP_STEPS = ["research", "thesis", "outline", "draft", "checks", "cover", "publish"] as const;
export type LoopStep = (typeof LOOP_STEPS)[number];
/** done; active (running now); waiting (on Yotam); warn (done, with a check to review); failed; stopped; pending. */
export type StepState = "done" | "active" | "waiting" | "warn" | "failed" | "stopped" | "pending";

export interface RunLike {
  id: number;
  stage: Stage;
  status: RunStatus;
  parentId: number | null;
  topicKey: string;
  error: string | null;
}

export interface Loop<R extends RunLike = RunLike> {
  key: string;
  first: R | null;
  second: R | null;
}

/** Pairs each stage-2 run with its stage-1 parent; newest first (by the newest run id in the loop). */
export function groupLoops<R extends RunLike>(runs: readonly R[]): Loop<R>[] {
  const firsts = new Map<number, Loop<R>>();
  const out: Loop<R>[] = [];
  for (const r of runs) {
    if (r.stage === 1 && !firsts.has(r.id)) {
      const loop: Loop<R> = { key: `run-${r.id}`, first: r, second: null };
      firsts.set(r.id, loop);
      out.push(loop);
    }
  }
  for (const r of runs) {
    if (r.stage !== 2) continue;
    const parent = r.parentId != null ? firsts.get(r.parentId) : undefined;
    // The newest stage 2 of a parent wins (a failed one may have been retried).
    if (parent && (!parent.second || parent.second.id < r.id)) parent.second = r;
    else if (!parent) out.push({ key: `run-${r.id}`, first: null, second: r });
  }
  const newest = (l: Loop<R>) => Math.max(l.first?.id ?? 0, l.second?.id ?? 0);
  return out.sort((a, b) => newest(b) - newest(a));
}

type States = Record<LoopStep, StepState>;

/** Steps in order whose output file is in the run folder (when we can see it). */
const STAGE1_FILES: [LoopStep, string][] = [
  ["research", "sources.md"],
  ["thesis", "thesis.proposed.md"],
  ["outline", "outline.md"],
];
const STAGE2_FILES: [LoopStep, string][] = [
  ["draft", "draft.md"],
  ["checks", "weekly-checks.json"],
  ["cover", "handed-over.md"],
];

function runPart(steps: [LoopStep, string][], status: RunStatus, files: ReadonlySet<string> | null, s: States, finished: RunStatus[]) {
  const names = steps.map(([n]) => n);
  if (finished.includes(status)) {
    for (const n of names) s[n] = "done";
    return;
  }
  // running, failed or over budget: the steps whose file exists are done; the next one is the live (or broken) one.
  let i = 0;
  if (files) while (i < steps.length && files.has(steps[i][1])) s[steps[i++][0]] = "done";
  if (i >= names.length) i = names.length - 1;
  s[names[i]] = status === "running" ? "active" : "failed";
  for (let j = i + 1; j < names.length; j++) s[names[j]] = status === "running" ? "pending" : "stopped";
}

/**
 * The state of each of the seven steps. `published` is whether the stage-2 item is live (the publish approval done).
 * `files` are the file names in content-runs/<slug>/, or null when the folder cannot be read here.
 */
export function loopTimeline(loop: Loop, files: ReadonlySet<string> | null = null, published = false): States {
  const s = Object.fromEntries(LOOP_STEPS.map((n) => [n, "pending"])) as States;
  const { first, second } = loop;

  if (first) {
    runPart(STAGE1_FILES, first.status, files, s, ["awaiting-approval", "approved", "rejected"]);
    if (first.status === "awaiting-approval") {
      // The model proposed; the thesis is his to write and the outline his to tick.
      s.thesis = "waiting";
      s.outline = "waiting";
    } else if (first.status === "rejected") {
      s.thesis = "stopped";
      s.outline = "stopped";
      for (const n of ["draft", "checks", "cover", "publish"] as const) s[n] = "stopped";
      return s;
    } else if (first.status !== "approved") {
      if (first.status !== "running") for (const n of ["draft", "checks", "cover", "publish"] as const) s[n] = "stopped";
      return s;
    }
  } else if (second) {
    // A stage 2 whose stage 1 is outside the list: stage 1 must have been approved.
    s.research = s.thesis = s.outline = "done";
  }

  if (!second) return s;
  runPart(STAGE2_FILES, second.status, files, s, ["draft-ready"]);
  if (second.status === "draft-ready") {
    if (second.error?.startsWith("checks:")) s.checks = "warn";
    s.publish = published ? "done" : "waiting";
  } else if (second.status !== "running") {
    s.publish = "stopped";
  }
  return s;
}

/** The step that needs Yotam now, if any (for the "your turn" links). */
export function waitingOn(states: States): LoopStep | null {
  return LOOP_STEPS.find((n) => states[n] === "waiting") ?? null;
}
