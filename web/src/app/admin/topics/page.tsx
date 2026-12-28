import AdminBlocked from "@/components/admin/AdminBlocked";
import AdminNav from "@/components/admin/AdminNav";
import { MODE_NAME } from "@/components/admin/labels";
import { topicControlsCopy, topicFormCopy, topicsT } from "@/components/admin/topics/strings";
import TopicControls from "@/components/admin/topics/TopicControls";
import TopicForm from "@/components/admin/topics/TopicForm";
import "@/components/admin/topics/topics.css";
import { adminMetadata, adminPage } from "@/lib/admin-guard";
import { appSecret } from "@/lib/config";
import { makeCsrfToken } from "@/lib/csrf";
import { MODES } from "@/lib/schema";
import { byPriority, type Topic } from "@/lib/topics/schema";
import { isTopicsWritable, readTopics } from "@/lib/topics/store";

export const dynamic = "force-dynamic";
export const generateMetadata = () => adminMetadata(topicsT()("metaTitle"));

export default async function AdminTopics() {
  const gate = await adminPage("/admin/topics/"); // signed out → sign-in; not the admin → 403 view
  if (gate.kind !== "ok") return <AdminBlocked gate={gate} />;
  const session = gate.session;
  const tr = topicsT();
  const secret = appSecret();
  const writable = Boolean(secret) && isTopicsWritable();
  const csrf = secret ? makeCsrfToken(secret, session.user.uid) : "";
  let topics: Topic[] | null = null;
  try {
    topics = (await readTopics()).topics;
  } catch {
    topics = null;
  }

  return (
    <main className="admin-main">
      <AdminNav current="topics" name={session.user.name} />
      <h1>{tr("title")}</h1>
      <p>{tr("intro")}</p>
      {!writable ? (
        <p className="admin-notice" role="status">
          {tr("readOnly")}
        </p>
      ) : null}
      {topics === null ? (
        <p className="admin-notice" role="alert">
          {tr("fileError")}
        </p>
      ) : (
        MODES.map((mode) => {
          const list = byPriority(topics, mode);
          const headingId = `topics-${mode}`;
          return (
            <section key={mode} aria-labelledby={headingId}>
              <h2 id={headingId}>
                {MODE_NAME[mode]} <span className="admin-hint">({tr("count", { n: list.length })})</span>
              </h2>
              {list.length === 0 ? <p>{tr("empty")}</p> : null}
              <ol className="admin-topics">
                {list.map((t, i) => (
                  <li key={t.id} data-status={t.status}>
                    <article aria-labelledby={`topic-${t.id}`}>
                      <h3 id={`topic-${t.id}`} className="admin-topic-head">
                        <bdi>{t.topic}</bdi>
                        <span className="admin-topic-status">{tr(`status.${t.status}`)}</span>
                      </h3>
                      <dl className="admin-topic-meta">
                        <dt>{tr("fields.priority")}</dt>
                        <dd>{t.priority}</dd>
                        <dt>{tr("fields.angle")}</dt>
                        <dd dir="auto">{t.angle || "—"}</dd>
                        <dt>{tr("fields.sources")}</dt>
                        <dd>
                          {t.sources.length ? (
                            <ul className="admin-topic-sources">
                              {t.sources.map((s) => (
                                <li key={s} dir="auto">
                                  {s}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            tr("noSources")
                          )}
                        </dd>
                        <dt>{tr("fields.createdAt")}</dt>
                        <dd>
                          <time dateTime={t.createdAt}>{t.createdAt}</time>
                        </dd>
                      </dl>
                      {writable ? (
                        <>
                          <TopicControls csrf={csrf} topic={t} first={i === 0} last={i === list.length - 1} copy={topicControlsCopy(t)} />
                          <details className="admin-topic-edit">
                            <summary>{tr("edit.summary", { topic: t.topic })}</summary>
                            <TopicForm csrf={csrf} topic={t} copy={topicFormCopy(true)} />
                          </details>
                        </>
                      ) : null}
                    </article>
                  </li>
                ))}
              </ol>
            </section>
          );
        })
      )}
      {writable && topics !== null ? (
        <section aria-labelledby="topics-add">
          <h2 id="topics-add">{tr("add.heading")}</h2>
          <TopicForm csrf={csrf} copy={topicFormCopy(false)} />
        </section>
      ) : null}
    </main>
  );
}
