import Link from "next/link";
import { MODE_NAME, TYPE_NAME } from "@/components/admin/labels";
import { ModeIcon, TypeIcon } from "@/components/admin/icons";
import { heT } from "@/i18n/he";
import { collectionOfItem } from "@/lib/cms/collections";
import { CMS_COPY } from "@/lib/cms/copy";
import type { ItemType, Mode } from "@/lib/schema";
import type { ModeCount } from "./counts";
import { COMMENT_DAYS, type Dashboard, type Reading, type Waiting } from "./load";

// The admin dashboard's four blocks (r10b AD1, R-UX-39), in his order: what waits for him, how much content there
// is, how it is read, what changed. Server components, no client JavaScript. Every figure is a prop from load.ts.

const D = heT("admin.dashboard");
const num = new Intl.NumberFormat("he-IL");
const n = (v: number) => num.format(v);

/** A collection list for one mode and type, optionally only its drafts. */
function listHref(mode: Mode, type: ItemType, drafts = false): string {
  const c = collectionOfItem({ mode, type });
  if (!c) return "/admin/content/";
  const p = new URLSearchParams();
  if ((c.filter.types?.length ?? 0) > 1) p.set("type", type);
  if (drafts) p.set("status", "draft");
  const q = p.toString();
  return `/admin/content/${c.key}/${q ? `?${q}` : ""}`;
}

function WaitingBlock({ w }: { w: Waiting }) {
  const rows: { key: string; label: string; count: number; href: string; hint?: string }[] = [];
  if (w.runs) {
    rows.push({ key: "draftsReady", label: D("waiting.draftsReady"), count: w.runs.draftsReady, href: "/admin/ai/runs/" });
    rows.push({ key: "proposals", label: D("waiting.proposals"), count: w.runs.proposals, href: "/admin/runs/" });
  }
  if (w.cmsDrafts !== null) rows.push({ key: "cmsDrafts", label: D("waiting.cmsDrafts"), count: w.cmsDrafts, href: "/admin/content/" });
  if (w.topics !== null) rows.push({ key: "topics", label: D("waiting.topics"), count: w.topics, href: "/admin/topics/" });
  if (w.comments !== null)
    rows.push({ key: "comments", label: D("waiting.comments"), count: w.comments, href: "/admin/comments/", hint: D("waiting.commentsHint", { days: COMMENT_DAYS }) });
  if (w.runs) rows.push({ key: "failed", label: D("waiting.failed"), count: w.runs.failed, href: "/admin/ai/runs/", hint: D("waiting.failedHint") });
  const open = rows.filter((r) => r.count > 0);
  const off = [w.runs ? null : D("waiting.runsOff"), w.comments === null ? D("waiting.commentsOff") : null, w.topics === null ? D("waiting.topicsOff") : null].filter(
    (s): s is string => s !== null,
  );
  return (
    <section className="adm-block adm-waiting" aria-labelledby="adm-waiting" data-block="waiting">
      <h2 id="adm-waiting">{D("waiting.heading")}</h2>
      {open.length === 0 ? (
        <p className="adm-calm" role="status">
          {D("waiting.none")}
        </p>
      ) : (
        <ul className="adm-waiting-list">
          {open.map((r) => (
            <li key={r.key} data-key={r.key} data-count={r.count} data-alert={r.key === "failed" ? "" : undefined}>
              <Link href={r.href}>
                <span className="adm-count">{n(r.count)}</span>
                <span className="adm-waiting-label">
                  {r.label}
                  {r.hint ? <span className="admin-hint"> {r.hint}</span> : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {off.length ? (
        <ul className="adm-off">
          {off.map((s) => (
            <li key={s} className="admin-hint">
              {s}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function ModeCard({ m }: { m: ModeCount }) {
  const name = MODE_NAME[m.mode];
  return (
    <article className="adm-mode-card" data-mode-card={m.mode} aria-labelledby={`adm-mode-${m.mode}`}>
      <span className="adm-mode-stripe" data-mode={m.mode} aria-hidden="true" />
      <header className="adm-mode-head">
        <ModeIcon mode={m.mode} />
        <h3 id={`adm-mode-${m.mode}`}>{name}</h3>
        <p className="admin-hint" data-totals="">
          {D("content.totals", { published: n(m.published), draft: n(m.draft) })}
        </p>
      </header>
      {m.types.length === 0 ? (
        <p className="admin-hint">{D("content.empty")}</p>
      ) : (
        <table className="adm-count-table">
          <caption className="sr-only">{D("content.caption", { mode: name })}</caption>
          <thead>
            <tr>
              <th scope="col">{D("content.type")}</th>
              <th scope="col">{D("content.published")}</th>
              <th scope="col">{D("content.drafts")}</th>
            </tr>
          </thead>
          <tbody>
            {m.types.map((t) => (
              <tr key={t.type} data-type={t.type} data-published={t.published} data-draft={t.draft}>
                <th scope="row">
                  <Link href={listHref(m.mode, t.type)}>
                    <TypeIcon type={t.type} />
                    <span>{D(`types.${t.type}`)}</span>
                  </Link>
                </th>
                <td>{n(t.published)}</td>
                <td>
                  {t.draft > 0 ? (
                    <Link href={listHref(m.mode, t.type, true)}>
                      {n(t.draft)}
                      <span className="sr-only"> {D("content.draftsOf", { type: D(`types.${t.type}`), mode: name })}</span>
                    </Link>
                  ) : (
                    n(0)
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="adm-mode-series" data-series={m.series}>
        <Link href="/admin/content/series/">
          <TypeIcon type="series" />
          <span>{D("content.seriesCount", { n: m.series })}</span>
        </Link>
      </p>
    </article>
  );
}

function ContentBlock({ content }: { content: ModeCount[] | null }) {
  return (
    <section className="adm-block adm-content" aria-labelledby="adm-content" data-block="content">
      <h2 id="adm-content">{D("content.heading")}</h2>
      {content === null ? (
        <p className="admin-notice" role="alert">
          {D("content.error")}
        </p>
      ) : (
        <div className="adm-mode-grid">
          {content.map((m) => (
            <ModeCard key={m.mode} m={m} />
          ))}
        </div>
      )}
    </section>
  );
}

function ReadingBlock({ r }: { r: Reading }) {
  return (
    <section className="adm-block adm-reading" aria-labelledby="adm-reading" data-block="reading" data-state={r.state}>
      <h2 id="adm-reading">{D("reading.heading")}</h2>
      {r.state === "off" ? (
        <p className="admin-hint">{D("reading.off")}</p>
      ) : r.state === "error" ? (
        <p className="admin-hint" role="status">
          {D("reading.error")}
        </p>
      ) : (
        <>
          {r.state === "stub" ? <p className="admin-notice">{D("reading.stub")}</p> : null}
          <dl className="adm-stats">
            {(["week", "month"] as const).map((k) => (
              <div key={k} className="adm-stat" data-range={k}>
                <dt>{D(`reading.${k}`)}</dt>
                <dd data-views={r[k] ?? 0}>
                  <span className="adm-stat-n">{n(r[k] ?? 0)}</span> <span className="admin-hint">{D("reading.views")}</span>
                </dd>
              </div>
            ))}
          </dl>
          {r.source ? <p className="admin-hint">{D(`reading.source.${r.source}`)}</p> : null}
          <h3 className="adm-subhead">{D("reading.top")}</h3>
          {r.top.length === 0 ? (
            <p className="admin-hint">{D("reading.topEmpty")}</p>
          ) : (
            <ol className="adm-top">
              {r.top.map((t) => (
                <li key={`${t.mode}/${t.slug}`} data-slug={t.slug} data-views={t.siteViews ?? t.ga4Views ?? 0}>
                  <ModeIcon mode={t.mode} />
                  <Link href={t.path}>
                    <bdi>{t.title}</bdi>
                  </Link>
                  <span className="admin-hint">{D("reading.viewsOf", { n: t.siteViews ?? t.ga4Views ?? 0 })}</span>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
      <p className="adm-more">
        <Link href="/admin/analytics/">{D("reading.more")}</Link>
      </p>
    </section>
  );
}

function RecentBlock({ recent }: { recent: Dashboard["recent"] }) {
  return (
    <section className="adm-block adm-recent" aria-labelledby="adm-recent" data-block="recent">
      <h2 id="adm-recent">{D("recent.heading")}</h2>
      {!recent || recent.length === 0 ? (
        <p className="admin-hint">{D("recent.empty")}</p>
      ) : (
        <ul className="adm-recent-list">
          {recent.map(({ row: r, changed }) => (
            <li key={r.id} data-id={r.id}>
              {r.mode ? <ModeIcon mode={r.mode} /> : null}
              <span className="adm-recent-main">
                <Link href={r.href ?? "/admin/content/"} className="cms-title">
                  <bdi>{r.title}</bdi>
                </Link>
                <span className="adm-recent-meta">
                  {r.mode ? <span className="adm-mode-chip">{MODE_NAME[r.mode]}</span> : null}
                  {r.type ? (
                    <span className="adm-type">
                      <TypeIcon type={r.type} />
                      {TYPE_NAME[r.type]}
                    </span>
                  ) : null}
                  <span className="cms-chip" data-status={r.status}>
                    {CMS_COPY.status[r.status ?? ""] ?? r.status}
                  </span>
                  <time dateTime={changed} className="admin-hint">
                    {D("recent.changed")} {changed}
                  </time>
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="adm-more">
        <Link href="/admin/content/">{D("recent.more")}</Link>
      </p>
    </section>
  );
}

export default function DashboardView({ data }: { data: Dashboard }) {
  return (
    <div className="adm-dash">
      <WaitingBlock w={data.waiting} />
      <ContentBlock content={data.content} />
      <ReadingBlock r={data.reading} />
      <RecentBlock recent={data.recent} />
    </div>
  );
}
