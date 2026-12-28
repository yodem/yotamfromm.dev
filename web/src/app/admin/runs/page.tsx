import AdminBlocked from "@/components/admin/AdminBlocked";
import AdminNav from "@/components/admin/AdminNav";
import { heT } from "@/i18n/he";
import { ApprovalCard, DraftCard, RunLog, RunNowForm } from "@/components/admin/runs/RunsPanels";
import { adminMetadata, adminPage } from "@/lib/admin-guard";
import { appSecret } from "@/lib/config";
import { makeCsrfToken } from "@/lib/csrf";
import { isoWeek, MAX_RUNS_PER_WEEK } from "@/lib/pipeline-runs/stages";
import { getRunStore } from "@/lib/pipeline-runs/store";
import { triggerConfig } from "@/lib/pipeline-runs/trigger";

export const dynamic = "force-dynamic";
export const generateMetadata = () => adminMetadata(heT("admin.runs")("metaTitle"));

const c = heT("admin.runs");

export default async function AdminRuns({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const gate = await adminPage("/admin/runs/");
  if (gate.kind !== "ok") return <AdminBlocked gate={gate} />;
  const session = gate.session;
  const nav = <AdminNav current="runs" name={session.user.name} />;
  const q = await searchParams;
  const doneMap = c.raw("done") as Record<string, string>;
  const done = q.done && Object.hasOwn(doneMap, q.done) ? doneMap[q.done] : null;
  const store = await getRunStore().catch(() => null);
  const secret = appSecret();
  if (!store || !secret) {
    return (
      <main className="admin-main">
        {nav}
        <h1>{c("title")}</h1>
        <p className="admin-notice" role="status">
          {c("notConfigured")}
        </p>
      </main>
    );
  }
  const now = new Date();
  const [runs, awaiting, drafts, count] = await Promise.all([
    store.list(30),
    store.byStatus("awaiting-approval"),
    store.byStatus("draft-ready"),
    store.weekCount(isoWeek(now)),
  ]);
  const last = runs[0];
  const csrf = makeCsrfToken(secret, session.user.uid);

  return (
    <main className="admin-main">
      {nav}
      <h1>{c("title")}</h1>
      {done ? (
        <p className="admin-notice" role="status">
          {done}
        </p>
      ) : null}

      <section aria-labelledby="runs-schedule">
        <h2 id="runs-schedule">{c("scheduleHeading")}</h2>
        <p>{c("noSchedule")}</p>
        <p>{c("capLine", { n: count, cap: MAX_RUNS_PER_WEEK })}</p>
        <p>
          {c("lastRun")}:{" "}
          {last ? (
            <span data-last-status={last.status}>
              <bdi>{last.topicTitle}</bdi> · {c(`status.${last.status}`)}
            </span>
          ) : (
            c("noRuns")
          )}
        </p>
      </section>

      <section aria-labelledby="runs-awaiting">
        <h2 id="runs-awaiting">{c("awaitingHeading")}</h2>
        {awaiting.length === 0 ? <p role="status">{c("awaitingNone")}</p> : awaiting.map((r) => <ApprovalCard key={r.id} run={r} csrf={csrf} />)}
      </section>

      <section aria-labelledby="runs-drafts">
        <h2 id="runs-drafts">{c("draftsHeading")}</h2>
        {drafts.length === 0 ? <p role="status">{c("draftsNone")}</p> : drafts.map((r) => <DraftCard key={r.id} run={r} />)}
      </section>

      <section aria-labelledby="runs-now">
        <h2 id="runs-now">{c("runNowHeading")}</h2>
        <RunNowForm csrf={csrf} enabled={triggerConfig() !== null} />
      </section>

      <section aria-labelledby="runs-log">
        <h2 id="runs-log">{c("logHeading")}</h2>
        <RunLog runs={runs} />
      </section>
    </main>
  );
}
