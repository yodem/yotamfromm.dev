import Link from "next/link";
import AdminBlocked from "@/components/admin/AdminBlocked";
import AiShell from "@/components/admin/ai/AiShell";
import { runStoreOrNull } from "@/components/admin/ai/load";
import { heT } from "@/i18n/he";
import { adminMetadata, adminPage } from "@/lib/admin-guard";
import {
  isoWeek,
  MAX_RUNS_PER_WEEK,
  PIPELINE_MODES,
  RUN_STATUSES,
  SCHEDULE,
  STEP_TIMEOUT_MS,
  TOKEN_BUDGET_PER_RUN,
  USD_BUDGET_PER_RUN,
  type Stage,
} from "@/lib/pipeline-runs/stages";
import "@/components/admin/ai/ai.css";
import "@/components/admin/how/how.css";

export const dynamic = "force-dynamic";

const t = heT("adminHow");
const runsT = heT("admin.runs");

export const generateMetadata = () => adminMetadata(t("metaTitle"));

const rows = (key: string) => t.raw(key) as { key?: string; name: string; text: string }[];
const lines = (key: string, values: Record<string, string> = {}) => (t.raw(key) as string[]).map((s) => s.replace(/\{(\w+)\}/g, (_, k) => values[k] ?? ""));

export default async function AdminHow() {
  const gate = await adminPage("/admin/ai/how/");
  if (gate.kind !== "ok") return <AdminBlocked gate={gate} />;
  const now = new Date();
  const week = isoWeek(now);
  const store = await runStoreOrNull();
  const count = store ? await store.weekCount(week).catch(() => null) : null;
  const live = process.env.PIPELINE_LIVE === "1";
  const stageLines: Record<Stage, string[]> = {
    1: lines("stageOne", { status: runsT("status.awaiting-approval") }),
    2: lines("stageTwo", { status: runsT("status.draft-ready") }),
  };
  const stageSteps = SCHEDULE.map((s) => ({ ...s, lines: stageLines[s.stage] }));

  return (
    <AiShell current="how" name={gate.session.user.name} heading={t("title")}>
      <p className="ai-intro">{t("intro")}</p>

      <section aria-labelledby="how-parts">
        <h2 id="how-parts">{t("partsHeading")}</h2>
        <ul className="how-parts">
          {rows("parts").map((p) => (
            <li key={p.key} className="ai-card" data-part={p.key}>
              <h3>{p.name}</h3>
              <p>{p.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how-pipeline">
        <h2 id="how-pipeline">{t("pipelineHeading")}</h2>
        <p className="ai-intro">{t("pipelineIntro")}</p>
        <ol className="how-steps" aria-label={t("pipelineLabel")} data-testid="how-steps">
          {stageSteps.flatMap((s) => {
            const stage = (
              <li key={`s${s.stage}`} data-who="job" data-stage={s.stage}>
                <h3>{runsT(`stage.${s.stage}`)}</h3>
                <ol>
                  {s.lines.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ol>
              </li>
            );
            const you = (
              <li key={`y${s.stage}`} data-who="you">
                <h3>{t(s.stage === 1 ? "yourStepOne.name" : "yourStepTwo.name")}</h3>
                <p>{t(s.stage === 1 ? "yourStepOne.text" : "yourStepTwo.text")}</p>
              </li>
            );
            return [stage, you];
          })}
        </ol>
      </section>

      <section aria-labelledby="how-limits" className="ai-card">
        <h2 id="how-limits">{t("limitsHeading")}</h2>
        <p className="ai-intro">{t("limitsIntro")}</p>
        <dl className="ai-meta" data-testid="how-limits">
          <dt>{t("limits.runs")}</dt>
          <dd data-k="runs">{MAX_RUNS_PER_WEEK}</dd>
          <dt>{t("limits.tokens")}</dt>
          <dd data-k="tokens">{TOKEN_BUDGET_PER_RUN.toLocaleString("en-US")}</dd>
          <dt>{t("limits.usd")}</dt>
          <dd data-k="usd">
            <bdi dir="ltr">${USD_BUDGET_PER_RUN}</bdi>
          </dd>
          <dt>{t("limits.timeout")}</dt>
          <dd data-k="timeout">{t("minutes", { n: STEP_TIMEOUT_MS / 60_000 })}</dd>
          <dt>{t("limits.modes")}</dt>
          <dd data-k="modes">{PIPELINE_MODES.length}</dd>
        </dl>
        <h3>{t("statusesHeading")}</h3>
        <ul className="how-statuses" data-testid="how-statuses">
          {RUN_STATUSES.map((s) => (
            <li key={s} data-status={s}>
              {runsT(`status.${s}`)}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how-live" className="ai-card how-live" data-live={live ? "on" : "off"}>
        <h2 id="how-live">{t("liveHeading")}</h2>
        <p role="status">{t(live ? "liveOn" : "liveOff")}</p>
        {count !== null ? <p data-testid="how-week">{t("weekCount", { week, n: count, cap: MAX_RUNS_PER_WEEK })}</p> : <p>{t("weekUnknown")}</p>}
      </section>

      <section aria-labelledby="how-skills">
        <h2 id="how-skills">{t("skillsHeading")}</h2>
        <p className="ai-intro">{t("skillsIntro")}</p>
        <dl className="how-skills">
          {rows("skills").flatMap((s) => [
            <dt key={`t-${s.name}`}>
              <bdi dir="ltr">{s.name}</bdi>
            </dt>,
            <dd key={`d-${s.name}`}>{s.text}</dd>,
          ])}
        </dl>
      </section>

      <section aria-labelledby="how-links">
        <h2 id="how-links">{t("linksHeading")}</h2>
        <ul className="how-links ai-list">
          {(
            [
              ["runs", "/admin/ai/runs/"],
              ["topics", "/admin/ai/topics/"],
              ["voice", "/admin/ai/voice/"],
              ["style", "/admin/ai/style/"],
              ["cms", "/admin/content/"],
            ] as const
          ).map(([k, href]) => (
            <li key={k}>
              <Link href={href}>{t(`links.${k}`)}</Link>
            </li>
          ))}
        </ul>
      </section>
    </AiShell>
  );
}
