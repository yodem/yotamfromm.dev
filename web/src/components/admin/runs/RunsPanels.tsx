import { heT } from "@/i18n/he";
import { PIPELINE_MODES, SCHEDULE_TZ } from "@/lib/pipeline-runs/stages";
import type { PipelineRun } from "@/lib/pipeline-runs/store";

const c = heT("admin.runs");
const modeName = (m: string) => heT("modes")(m);

const ACTION = "/api/pipeline/admin/";

export const whenLabel = (iso: string | Date): string =>
  new Intl.DateTimeFormat("he-IL", { timeZone: SCHEDULE_TZ, dateStyle: "full", timeStyle: "short" }).format(new Date(iso));

/** One proposal waiting for Yotam: the model's thesis proposal (read only), his thesis, the outline he ticks. */
export function ApprovalCard({ run, csrf }: { run: PipelineRun; csrf: string }) {
  const t = `thesis-${run.id}`;
  const o = `outline-${run.id}`;
  return (
    <article id={`run-${run.id}`} className="admin-preview" data-run={run.id} aria-labelledby={`run-h-${run.id}`}>
      <h3 id={`run-h-${run.id}`}>
        <bdi>{run.topicTitle}</bdi> · {modeName(run.mode)} · {run.week}
      </h3>
      <h4>{c("proposalThesis")}</h4>
      <p dir="auto" className="admin-outbox-text">
        {run.proposalThesis}
      </p>
      <form method="post" action={ACTION} className="admin-form">
        <input type="hidden" name="csrf" value={csrf} />
        <input type="hidden" name="run" value={run.id} />
        <div className="admin-field">
          <label htmlFor={t}>{c("yourThesis")}</label>
          <textarea id={t} name="thesis" rows={4} dir="auto" required aria-describedby={`${t}-hint`} />
          <p id={`${t}-hint`} className="admin-hint">
            {c("yourThesisHint")}
          </p>
        </div>
        <div className="admin-field">
          <label htmlFor={o}>{c("outline")}</label>
          <textarea id={o} name="outline" rows={12} dir="auto" defaultValue={run.proposalOutline ?? ""} aria-describedby={`${o}-hint`} />
          <p id={`${o}-hint`} className="admin-hint">
            {c("outlineHint")}
          </p>
        </div>
        <button type="submit" name="intent" value="approve">
          {c("approve")}
        </button>{" "}
        <button type="submit" name="intent" value="reject" formNoValidate>
          {c("reject")}
        </button>
      </form>
    </article>
  );
}

export function DraftCard({ run }: { run: PipelineRun }) {
  return (
    <article id={`run-${run.id}`} data-run={run.id} aria-labelledby={`run-h-${run.id}`}>
      <h3 id={`run-h-${run.id}`}>
        <bdi>{run.draftTitle || run.topicTitle}</bdi> · {modeName(run.mode)}
      </h3>
      <p className="admin-hint">{c("draftOnly")}</p>
      {run.previewUrl ? (
        <p>
          <a href={run.previewUrl}>{c("preview")}</a> · <bdi dir="ltr">{run.draftPath}</bdi>
        </p>
      ) : (
        <p>
          <bdi dir="ltr">{run.draftPath}</bdi>
        </p>
      )}
      {run.draftMarkdown ? (
        <details>
          <summary>{c("showDraft")}</summary>
          <pre className="admin-outbox-text" dir="auto">
            {run.draftMarkdown}
          </pre>
        </details>
      ) : null}
    </article>
  );
}

export function RunNowForm({ csrf, enabled }: { csrf: string; enabled: boolean }) {
  return (
    <form method="post" action={ACTION} className="admin-form">
      <input type="hidden" name="csrf" value={csrf} />
      <div className="admin-field">
        <label htmlFor="run-stage">{c("runNowStage")}</label>
        <select id="run-stage" name="stage" defaultValue="1" disabled={!enabled}>
          <option value="1">{c("stage.1")}</option>
          <option value="2">{c("stage.2")}</option>
        </select>
      </div>
      <div className="admin-field">
        <label htmlFor="run-mode">{c("runNowMode")}</label>
        <select id="run-mode" name="mode" defaultValue="all" disabled={!enabled}>
          <option value="all">{c("allModes")}</option>
          {PIPELINE_MODES.map((m) => (
            <option key={m} value={m}>
              {modeName(m)}
            </option>
          ))}
        </select>
      </div>
      <button type="submit" name="intent" value="run-now" disabled={!enabled} aria-describedby="run-now-hint">
        {c("runNow")}
      </button>
      <p id="run-now-hint" className="admin-hint">
        {enabled ? c("runNowHint") : c("runNowOff")}
      </p>
    </form>
  );
}

export function RunLog({ runs }: { runs: PipelineRun[] }) {
  if (runs.length === 0) return <p role="status">{c("noRuns")}</p>;
  return (
    <table className="admin-table">
      <thead>
        <tr>
          <th scope="col">{c("cols.topic")}</th>
          <th scope="col">{c("cols.id")}</th>
          <th scope="col">{c("cols.week")}</th>
          <th scope="col">{c("cols.mode")}</th>
          <th scope="col">{c("cols.stage")}</th>
          <th scope="col">{c("cols.status")}</th>
          <th scope="col">{c("cols.tokens")}</th>
          <th scope="col">{c("cols.started")}</th>
        </tr>
      </thead>
      <tbody>
        {runs.map((r) => (
          <tr key={r.id} data-run-status={r.status}>
            <td>
              <bdi>{r.topicTitle}</bdi>
              {r.error ? (
                <span className="admin-hint" dir="auto">
                  {" "}
                  ({r.error})
                </span>
              ) : null}
            </td>
            <td>{r.id}</td>
            <td>{r.week}</td>
            <td>{modeName(r.mode)}</td>
            <td>{r.stage}</td>
            <td>{c(`status.${r.status}`)}</td>
            <td>{r.tokens.toLocaleString("he-IL")}</td>
            <td>
              <time dateTime={r.startedAt}>{whenLabel(r.startedAt)}</time>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
