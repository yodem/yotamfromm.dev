import Link from "next/link";
import AdminBlocked from "@/components/admin/AdminBlocked";
import AiShell from "@/components/admin/ai/AiShell";
import { aiT } from "@/components/admin/ai/copy";
import { editorHref, isItemPublished, readRunFolder } from "@/components/admin/ai/data";
import { runStoreOrNull } from "@/components/admin/ai/load";
import SourcesList from "@/components/admin/ai/SourcesList";
import Timeline from "@/components/admin/ai/Timeline";
import { loopTimeline, type Loop } from "@/components/admin/ai/loop-steps";
import { ApprovalCard, DraftCard, whenLabel } from "@/components/admin/runs/RunsPanels";
import { heT } from "@/i18n/he";
import { adminMetadata, adminPage } from "@/lib/admin-guard";
import { appSecret } from "@/lib/config";
import { makeCsrfToken } from "@/lib/csrf";
import { TOKEN_BUDGET_PER_RUN, USD_BUDGET_PER_RUN } from "@/lib/pipeline-runs/stages";
import type { PipelineRun } from "@/lib/pipeline-runs/store";

export const dynamic = "force-dynamic";
export const generateMetadata = () => adminMetadata(`${aiT("metaTitle")}: ${aiT("runDetails")}`);

const runsT = heT("admin.runs");
const modeName = (m: string) => heT("modes")(m);

type P = { params: Promise<{ id: string }> };

const bytes = (n: number) => (n < 1024 ? `${n} B` : `${(n / 1024).toFixed(1)} KB`);

export default async function AdminAiRun({ params }: P) {
  const { id: raw } = await params;
  const gate = await adminPage(`/admin/ai/runs/${encodeURIComponent(raw)}/`);
  if (gate.kind !== "ok") return <AdminBlocked gate={gate} />;
  const session = gate.session;
  const id = /^\d{1,9}$/.test(raw) ? Number(raw) : 0;
  const store = await runStoreOrNull();
  const secret = appSecret();
  const shell = (body: React.ReactNode, heading = aiT("runDetails")) => (
    <AiShell current="runs" name={session.user.name} heading={heading}>
      <p>
        <Link href="/admin/ai/runs/">{aiT("run.back")}</Link>
      </p>
      {body}
    </AiShell>
  );
  if (!store || !secret) {
    return shell(
      <p className="admin-notice" role="status">
        {aiT("notConfigured")}
      </p>,
    );
  }
  const run = id > 0 ? await store.get(id).catch(() => null) : null;
  if (!run) return shell(<p role="alert">{aiT("run.notFound")}</p>);

  // The other half of the loop: the parent stage 1, or the newest stage 2 grown from this one.
  let other: PipelineRun | null = null;
  if (run.stage === 2 && run.parentId) other = await store.get(run.parentId).catch(() => null);
  if (run.stage === 1) {
    const recent = await store.list(200).catch(() => [] as PipelineRun[]);
    other = recent.filter((r) => r.stage === 2 && r.parentId === run.id).sort((a, b) => b.id - a.id)[0] ?? null;
  }
  const loop: Loop<PipelineRun> = run.stage === 1 ? { key: `run-${run.id}`, first: run, second: other } : { key: `run-${run.id}`, first: other, second: run };
  const [folder, published] = await Promise.all([readRunFolder(run.slug), isItemPublished(loop.second?.draftPath ?? null)]);
  const states = loopTimeline(loop, folder?.names ?? null, published);
  const csrf = makeCsrfToken(secret, session.user.uid);
  const pct = Math.min(100, Math.round((run.tokens / TOKEN_BUDGET_PER_RUN) * 100));
  const editor = run.stage === 2 ? editorHref(run.draftPath) : null;

  return shell(
    <>
      <p className="admin-hint">
        {modeName(run.mode)} · {run.week} · {aiT("runs.stageRun", { stage: run.stage, id: run.id })} · {runsT(`status.${run.status}`)}
      </p>
      <Timeline states={states} topic={run.topicTitle} id={`tl-run-${run.id}`} />
      {other ? (
        <p>
          <Link href={`/admin/ai/runs/${other.id}/`}>{aiT(run.stage === 1 ? "run.childRun" : "run.parentRun")}</Link>
        </p>
      ) : null}

      <div className="ai-columns">
        <section aria-labelledby="run-meta" className="ai-card">
          <h2 id="run-meta">{aiT("run.meta")}</h2>
          <dl className="ai-meta">
            <dt>{aiT("run.week")}</dt>
            <dd>{run.week}</dd>
            <dt>{aiT("run.mode")}</dt>
            <dd>{modeName(run.mode)}</dd>
            <dt>{aiT("run.trigger")}</dt>
            <dd>{aiT(`run.triggers.${run.trigger}`)}</dd>
            <dt>{aiT("run.started")}</dt>
            <dd>
              <time dateTime={run.startedAt}>{whenLabel(run.startedAt)}</time>
            </dd>
            <dt>{aiT("run.finished")}</dt>
            <dd>{run.finishedAt ? <time dateTime={run.finishedAt}>{whenLabel(run.finishedAt)}</time> : aiT("run.notFinished")}</dd>
          </dl>
        </section>

        <section aria-labelledby="run-costs" className="ai-card">
          <h2 id="run-costs">{aiT("run.costsHeading")}</h2>
          <dl className="ai-meta">
            <dt>{aiT("run.tokensUsed")}</dt>
            <dd>
              {run.tokens.toLocaleString("he-IL")} ({aiT("run.budgetUsed", { pct })})
            </dd>
            <dt>{aiT("run.tokenBudget")}</dt>
            <dd>{TOKEN_BUDGET_PER_RUN.toLocaleString("he-IL")}</dd>
            <dt>{aiT("run.usdBudget")}</dt>
            <dd>
              <bdi dir="ltr">${USD_BUDGET_PER_RUN}</bdi>
            </dd>
          </dl>
          <p className="admin-hint">{aiT("run.usdNote")}</p>
        </section>
      </div>

      {run.error ? (
        <section aria-labelledby="run-error">
          <h2 id="run-error">{aiT("run.errorHeading")}</h2>
          <pre className="ai-text" dir="auto">
            {run.error}
          </pre>
        </section>
      ) : null}

      {run.stage === 1 && run.status === "awaiting-approval" ? (
        <section aria-labelledby="run-approve">
          <h2 id="run-approve">{runsT("awaitingHeading")}</h2>
          <ApprovalCard run={run} csrf={csrf} />
        </section>
      ) : (
        <section aria-labelledby="run-thesis">
          <h2 id="run-thesis">{aiT("run.thesisHeading")}</h2>
          {(loop.first?.approvedThesis ?? null) ? (
            <>
              <h3>{aiT("run.approvedThesis")}</h3>
              <p dir="auto" className="ai-text">
                {loop.first?.approvedThesis}
              </p>
              <details>
                <summary>{aiT("run.approvedOutline")}</summary>
                <pre className="ai-text" dir="auto">
                  {loop.first?.approvedOutline}
                </pre>
              </details>
            </>
          ) : null}
          {loop.first?.proposalThesis ? (
            <details>
              <summary>{aiT("run.proposalThesis")}</summary>
              <pre className="ai-text" dir="auto">
                {loop.first.proposalThesis}
              </pre>
            </details>
          ) : null}
          {!loop.first?.approvedThesis && !loop.first?.proposalThesis ? <p className="admin-hint">—</p> : null}
        </section>
      )}

      {run.stage === 2 && run.status === "draft-ready" ? (
        <section aria-labelledby="run-draft">
          <h2 id="run-draft">{aiT("run.draftHeading")}</h2>
          {published ? <p role="status">{aiT("run.published")}</p> : <p>{aiT("run.publishApproval")}</p>}
          {editor ? (
            <p>
              <Link href={editor}>{aiT("run.openEditor")}</Link>
            </p>
          ) : null}
          <DraftCard run={run} />
        </section>
      ) : null}

      <section aria-labelledby="run-sources">
        <h2 id="run-sources">{aiT("run.sourcesHeading")}</h2>
        {folder?.sources?.length ? <SourcesList sources={folder.sources} /> : <p className="admin-hint">{folder ? aiT("topics.noneGathered") : aiT("noFolder")}</p>}
      </section>

      <section aria-labelledby="run-logs">
        <h2 id="run-logs">{aiT("run.logsHeading")}</h2>
        {!folder ? (
          <p className="admin-hint">{aiT("noFolder")}</p>
        ) : (
          <>
            {folder.logs.map((l) => (
              <details key={l.name}>
                <summary>
                  <bdi dir="ltr">{l.name}</bdi>
                </summary>
                <pre className="ai-text" dir="auto">
                  {l.text}
                </pre>
              </details>
            ))}
            <h3>{aiT("run.filesHeading")}</h3>
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">{aiT("run.fileCols.name")}</th>
                  <th scope="col">{aiT("run.fileCols.size")}</th>
                  <th scope="col">{aiT("run.fileCols.modified")}</th>
                </tr>
              </thead>
              <tbody>
                {folder.files.map((f) => (
                  <tr key={f.name}>
                    <td>
                      <bdi dir="ltr">{f.name}</bdi>
                    </td>
                    <td>
                      <bdi dir="ltr">{bytes(f.size)}</bdi>
                    </td>
                    <td>
                      <time dateTime={f.modified}>{whenLabel(f.modified)}</time>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>
    </>,
    run.draftTitle || run.topicTitle,
  );
}
