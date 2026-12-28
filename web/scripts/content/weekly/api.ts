// The job's two JobApi implementations:
//   httpApi   – the real one: signed POSTs to the site's /api/pipeline/webhook (the site owns the run table);
//   memoryApi – the dry run's in-process stand-in, with the same caps and no-double-run rules (tests cover both).
import type { PipelineMode, RunStatus, Stage } from "../../../src/lib/pipeline-runs/stages";
import type { ClaimReply, JobApi } from "./job";

export interface HttpApiDeps {
  url: string;
  sign: (body: string) => string;
  header: string;
  fetch?: typeof fetch;
  timeoutMs?: number;
}

export function httpApi(d: HttpApiDeps): JobApi {
  const f = d.fetch ?? fetch;
  async function call(payload: Record<string, unknown>): Promise<{ status: number; body: Record<string, unknown> }> {
    const body = JSON.stringify(payload);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), d.timeoutMs ?? 20_000);
    try {
      const res = await f(d.url, {
        method: "POST",
        headers: { "content-type": "application/json", [d.header]: d.sign(body) },
        body,
        signal: ctrl.signal,
      });
      const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      if (res.status === 400 || res.status === 401 || res.status === 503 || res.status >= 500) throw new Error(`site webhook ${res.status} ${String(json.reason ?? json.error ?? "")}`);
      return { status: res.status, body: json };
    } finally {
      clearTimeout(timer);
    }
  }
  return {
    async state(week) {
      const r = await call({ action: "state", week });
      return { count: Number(r.body.count ?? 0), cap: Number(r.body.cap ?? 0), usedTopics: (r.body.usedTopics as string[]) ?? [] };
    },
    async claim(req) {
      const r = await call({ action: "claim", ...req });
      return r.body as unknown as ClaimReply;
    },
    async heartbeat(runId, tokens) {
      return (await call({ action: "heartbeat", runId, tokens })).status === 200;
    },
    async finish(runId, report) {
      return (await call({ action: "finish", runId, ...report })).status === 200;
    },
  };
}

interface MemRun {
  id: number;
  week: string;
  mode: PipelineMode;
  stage: Stage;
  status: RunStatus;
  topicKey: string;
  topicTitle: string;
  slug: string;
  parentId: number | null;
  thesis: string | null;
  outline: string | null;
  approvedAt: string | null;
  proposal?: { thesis: string; outline: string };
}

/** In-process run table for the dry run. `approveAll` stands in for Yotam (stub content only, labelled as such). */
export function memoryApi(cap: number, now: () => Date = () => new Date()) {
  const runs: MemRun[] = [];
  const live1 = (r: MemRun) => r.stage === 1 && ["running", "awaiting-approval", "approved"].includes(r.status);
  const api: JobApi = {
    async state(week) {
      return { count: runs.filter((r) => r.week === week).length, cap, usedTopics: runs.filter(live1).map((r) => r.topicKey) };
    },
    async claim(req): Promise<ClaimReply> {
      if (runs.some((r) => r.status === "running")) return { ok: false, reason: "busy" };
      if (runs.filter((r) => r.week === req.week).length >= cap) return { ok: false, reason: "cap" };
      let base: Omit<MemRun, "id" | "status" | "week" | "stage">;
      let parent: MemRun | undefined;
      if (req.stage === 1) {
        if (!req.topic) return { ok: false, reason: "invalid" };
        if (runs.some((r) => live1(r) && r.week === req.week && r.mode === req.mode)) return { ok: false, reason: "duplicate" };
        if (runs.some((r) => live1(r) && r.topicKey === req.topic?.key)) return { ok: false, reason: "topic-used" };
        base = { mode: req.mode, topicKey: req.topic.key, topicTitle: req.topic.title, slug: req.topic.slug, parentId: null, thesis: null, outline: null, approvedAt: null };
      } else {
        parent = runs
          .filter((p) => p.stage === 1 && p.mode === req.mode && p.status === "approved")
          .filter((p) => !runs.some((c) => c.parentId === p.id && ["running", "draft-ready"].includes(c.status)))
          .sort((a, b) => String(b.approvedAt).localeCompare(String(a.approvedAt)))[0];
        if (!parent) return { ok: false, reason: "no-approved-outline" };
        base = { ...parent, parentId: parent.id, thesis: null, outline: null, approvedAt: null };
      }
      const run: MemRun = { ...base, id: runs.length + 1, week: req.week, stage: req.stage, status: "running" };
      runs.push(run);
      return {
        ok: true,
        run: { id: run.id, slug: run.slug, topicTitle: run.topicTitle, mode: run.mode, stage: run.stage },
        approved: parent ? { thesis: parent.thesis, outline: parent.outline, approvedAt: parent.approvedAt } : null,
      };
    },
    async heartbeat(runId) {
      return runs.find((r) => r.id === runId)?.status === "running";
    },
    async finish(runId, report) {
      const r = runs.find((x) => x.id === runId);
      if (!r || r.status !== "running") return false;
      const ok1 = ["awaiting-approval", "failed", "over-budget"], ok2 = ["draft-ready", "failed", "over-budget"];
      if (!(r.stage === 1 ? ok1 : ok2).includes(report.status)) return false;
      r.status = report.status;
      if (report.proposal) r.proposal = report.proposal;
      return true;
    },
  };
  return {
    api,
    runs,
    /** Dry run only: approve every proposal with a labelled stub thesis and all its claims ticked. */
    approveAll(thesisFor: (r: { slug: string; proposal?: { thesis: string; outline: string } }) => string) {
      for (const r of runs.filter((x) => x.status === "awaiting-approval")) {
        r.status = "approved";
        r.thesis = thesisFor(r);
        r.outline = (r.proposal?.outline ?? "").replace(/^(\s*[-*]) \[ \]/gm, "$1 [x]");
        r.approvedAt = now().toISOString();
      }
    },
  };
}
