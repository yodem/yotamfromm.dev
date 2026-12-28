import Link from "next/link";
import AdminBlocked from "@/components/admin/AdminBlocked";
import AiShell from "@/components/admin/ai/AiShell";
import { aiT } from "@/components/admin/ai/copy";
import LoopCard from "@/components/admin/ai/LoopCard";
import { loopViews, runStoreOrNull } from "@/components/admin/ai/load";
import Timeline from "@/components/admin/ai/Timeline";
import { loopTimeline, waitingOn } from "@/components/admin/ai/loop-steps";
import { RunNowForm } from "@/components/admin/runs/RunsPanels";
import { heT } from "@/i18n/he";
import { adminMetadata, adminPage } from "@/lib/admin-guard";
import { appSecret } from "@/lib/config";
import { makeCsrfToken } from "@/lib/csrf";
import { isoWeek, MAX_RUNS_PER_WEEK } from "@/lib/pipeline-runs/stages";
import { triggerConfig } from "@/lib/pipeline-runs/trigger";

export const dynamic = "force-dynamic";
export const generateMetadata = () => adminMetadata(aiT("metaTitle"));

const runsT = heT("admin.runs");

export default async function AdminAi() {
  const gate = await adminPage("/admin/ai/");
  if (gate.kind !== "ok") return <AdminBlocked gate={gate} />;
  const session = gate.session;
  const store = await runStoreOrNull();
  const secret = appSecret();
  const now = new Date();

  const runs = store ? await store.list(60).catch(() => null) : null;
  const count = store ? await store.weekCount(isoWeek(now)).catch(() => null) : null;
  const views = runs ? await loopViews(runs, 12) : [];
  const yours = views.filter((v) => waitingOn(loopTimeline(v.loop, v.files, v.published)) !== null);

  return (
    <AiShell current="overview" name={session.user.name} heading={aiT("title")}>
      <p className="ai-intro">{aiT("intro")}</p>
      <p>
        <Link href="/admin/ai/how/">{heT("adminHow")("linkFromAi")}</Link>
      </p>

      <section aria-labelledby="ai-loop">
        <h2 id="ai-loop">{aiT("loopHeading")}</h2>
        <p className="ai-intro">{aiT("loopIntro")}</p>
        <Timeline topic={aiT("loopHeading")} id="ai-legend" />
      </section>

      {!store || !secret || runs === null ? (
        <p className="admin-notice" role="status">
          {aiT("notConfigured")}
        </p>
      ) : (
        <>
          <div className="ai-columns">
            <section aria-labelledby="ai-yours" className="ai-card">
              <h2 id="ai-yours">{aiT("yourTurn")}</h2>
              {yours.length === 0 ? (
                <p role="status">{aiT("yourTurnNone")}</p>
              ) : (
                <ul className="ai-list">
                  {yours.map((v) => {
                    const step = waitingOn(loopTimeline(v.loop, v.files, v.published));
                    const run = step === "publish" ? v.loop.second : v.loop.first;
                    const topic = (v.loop.first ?? v.loop.second)?.topicTitle ?? "";
                    return run ? (
                      <li key={v.loop.key}>
                        <Link href={`/admin/ai/runs/${run.id}/`}>
                          {aiT(step === "publish" ? "approveDraftLink" : "approveOutlineLink", { topic })}
                        </Link>
                      </li>
                    ) : null;
                  })}
                </ul>
              )}
            </section>

            <section aria-labelledby="ai-schedule" className="ai-card">
              <h2 id="ai-schedule">{runsT("scheduleHeading")}</h2>
              <p>{runsT("noSchedule")}</p>
              {count !== null ? <p>{runsT("capLine", { n: count, cap: MAX_RUNS_PER_WEEK })}</p> : null}
            </section>

            <section aria-labelledby="ai-now" className="ai-card">
              <h2 id="ai-now">{runsT("runNowHeading")}</h2>
              <RunNowForm csrf={makeCsrfToken(secret, session.user.uid)} enabled={triggerConfig() !== null} />
            </section>
          </div>

          <section aria-labelledby="ai-latest">
            <h2 id="ai-latest">{aiT("latestHeading")}</h2>
            {views.length === 0 ? (
              <p role="status">{runsT("noRuns")}</p>
            ) : (
              <div className="ai-grid">
                {views.slice(0, 6).map((v) => (
                  <LoopCard key={v.loop.key} loop={v.loop} files={v.files} published={v.published} />
                ))}
              </div>
            )}
            <p>
              <Link href="/admin/ai/runs/">{aiT("allRuns")}</Link>
            </p>
          </section>
        </>
      )}
    </AiShell>
  );
}
