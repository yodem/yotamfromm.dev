import Link from "next/link";
import AdminBlocked from "@/components/admin/AdminBlocked";
import { MODE_NAME } from "@/components/admin/labels";
import AiShell from "@/components/admin/ai/AiShell";
import { aiT } from "@/components/admin/ai/copy";
import { readRunFolder } from "@/components/admin/ai/data";
import { runStoreOrNull } from "@/components/admin/ai/load";
import SourcesList from "@/components/admin/ai/SourcesList";
import { whenLabel } from "@/components/admin/runs/RunsPanels";
import { heT } from "@/i18n/he";
import { adminMetadata, adminPage } from "@/lib/admin-guard";
import type { PipelineRun } from "@/lib/pipeline-runs/store";
import { MODES } from "@/lib/schema";
import { byPriority, type Topic } from "@/lib/topics/schema";
import { readTopics } from "@/lib/topics/store";

export const dynamic = "force-dynamic";
export const generateMetadata = () => adminMetadata(`${aiT("metaTitle")}: ${aiT("sections.topics")}`);

const topicsT = heT("admin.topics");
const runsT = heT("admin.runs");

/** The run folder and run-table key the weekly job uses for a topic (weekly/topics.ts: slug, else id; key id:<id>). */
const slugOf = (t: Topic) => t.slug ?? t.id;
const keyOf = (t: Topic) => `id:${t.id}`;

export default async function AdminAiTopics() {
  const gate = await adminPage("/admin/ai/topics/");
  if (gate.kind !== "ok") return <AdminBlocked gate={gate} />;
  let topics: Topic[] | null = null;
  try {
    topics = (await readTopics()).topics;
  } catch {
    topics = null;
  }
  const store = await runStoreOrNull();
  const runs: PipelineRun[] = store ? await store.list(200).catch(() => []) : [];
  const folders = new Map(
    await Promise.all((topics ?? []).map(async (t) => [t.id, await readRunFolder(slugOf(t))] as const)),
  );

  return (
    <AiShell current="topics" name={gate.session.user.name} heading={aiT("topics.heading")}>
      <p className="ai-intro">
        {aiT("topics.intro")} <Link href="/admin/topics/">{aiT("topics.editLink")}</Link>
      </p>
      {topics === null ? (
        <p className="admin-notice" role="alert">
          {aiT("topics.fileError")}
        </p>
      ) : (
        MODES.map((mode) => {
          const list = byPriority(topics, mode);
          const hid = `ai-topics-${mode}`;
          return (
            <section key={mode} aria-labelledby={hid}>
              <h2 id={hid}>{MODE_NAME[mode]}</h2>
              {list.length === 0 ? (
                <p>{aiT("topics.empty")}</p>
              ) : (
                <div className="ai-grid">
                  {list.map((t) => {
                    const folder = folders.get(t.id) ?? null;
                    const mine = runs.filter((r) => r.topicKey === keyOf(t) || r.slug === slugOf(t));
                    const hId = `ai-topic-${t.id}`;
                    return (
                      <article key={t.id} className="ai-card" aria-labelledby={hId} data-topic-status={t.status}>
                        <h3 id={hId}>
                          <bdi>{t.topic}</bdi>
                        </h3>
                        <dl className="ai-meta">
                          <dt>{aiT("topics.cols.status")}</dt>
                          <dd>{topicsT(`status.${t.status}`)}</dd>
                          <dt>{aiT("topics.cols.priority")}</dt>
                          <dd>{t.priority}</dd>
                          <dt>{aiT("topics.cols.slug")}</dt>
                          <dd>
                            <bdi dir="ltr">{slugOf(t)}</bdi>
                          </dd>
                        </dl>
                        <h4>{aiT("topics.listed")}</h4>
                        {t.sources.length ? (
                          <ul className="ai-list">
                            {t.sources.map((s) => (
                              <li key={s} dir="auto">
                                {s}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="admin-hint">—</p>
                        )}
                        <h4>{aiT("topics.gathered")}</h4>
                        {folder?.sources?.length ? (
                          <details>
                            <summary>
                              {aiT("topics.gatheredCount", { n: folder.sources.length })}
                              {folder.gatheredAt ? ` · ${aiT("topics.gatheredAt", { when: whenLabel(folder.gatheredAt) })}` : ""}
                            </summary>
                            <SourcesList sources={folder.sources} />
                          </details>
                        ) : (
                          <p className="admin-hint">{folder ? aiT("topics.noneGathered") : aiT("noFolder")}</p>
                        )}
                        <h4>{aiT("topics.runsFor")}</h4>
                        {mine.length ? (
                          <ul className="ai-list">
                            {mine.map((r) => (
                              <li key={r.id}>
                                <Link href={`/admin/ai/runs/${r.id}/`}>{aiT("runs.stageRun", { stage: r.stage, id: r.id })}</Link> · {r.week} ·{" "}
                                {runsT(`status.${r.status}`)}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="admin-hint">{aiT("topics.noRuns")}</p>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })
      )}
    </AiShell>
  );
}
