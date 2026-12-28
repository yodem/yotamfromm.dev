import Link from "next/link";
import { MODE_NAME } from "@/components/admin/labels";
import { heT } from "@/i18n/he";
import type { AnalyticsReport, Range, SourceState } from "@/lib/analytics/types";
import { RANGES } from "@/lib/analytics/types";
import type { VercelAnalytics } from "@/lib/analytics/vercel-api";
import { MODES } from "@/lib/schema";

const C = heT("admin.analytics");

// The "אנליטיקה" screen's sections. Server components, plain tables (admin-table), no client JavaScript: the range
// switch is a pair of links. Every table has a caption and header scopes; a missing figure reads "אין נתונים".

const num = new Intl.NumberFormat("he-IL");
const n = (v: number | null | undefined) => (v == null ? C("none") : num.format(v));
const shortDay = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}`;

function SourceNote({ state }: { state: SourceState }) {
  if (state === "off") return <p className="admin-hint">{C("notConfigured")}</p>;
  if (state === "error") return <p className="admin-hint" role="status">{C("failed")}</p>;
  return null;
}

export function StubBanner({ report }: { report: AnalyticsReport }) {
  if (!report.stub) return null;
  return (
    <p className="admin-notice" role="status" data-analytics-stub="">
      {C("stubBanner")}
    </p>
  );
}

export function RangeNav({ range }: { range: Range }) {
  return (
    <nav aria-label={C("rangeNav")}>
      <ul className="admin-summary">
        {RANGES.map((r) => (
          <li key={r}>
            <Link href={`/admin/analytics/?range=${r}`} aria-current={r === range ? "page" : undefined}>
              {C(`range.${r}`)} ({C(`rangeLong.${r}`)})
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function TopItems({ report, range }: { report: AnalyticsReport; range: Range }) {
  const { sources } = report;
  return (
    <section aria-labelledby="an-top">
      <h2 id="an-top">
        {C("topHeading")}: {C(`range.${range}`)}
      </h2>
      {!report.stub && sources.ga4 === "off" ? <p className="admin-hint">{C("ga4Off")}</p> : null}
      {!report.stub && sources.ga4 === "error" ? <p className="admin-hint" role="status">{C("ga4Error")}</p> : null}
      {!report.stub && sources.siteViews === "live" ? (
        <p className="admin-hint">{report.siteViewsSince ? C("siteSince", { day: report.siteViewsSince }) : C("siteNone")}</p>
      ) : null}
      {MODES.map((m) => {
        const rows = report.top[range][m];
        return (
          <div key={m} data-analytics-mode={m}>
            <h3 id={`an-top-${m}`}>{MODE_NAME[m]}</h3>
            {rows.length === 0 ? (
              <p>{C("noItems")}</p>
            ) : (
              <table className="admin-table">
                <caption>{C("topCaption", { mode: MODE_NAME[m], range: C(`rangeLong.${range}`) })}</caption>
                <thead>
                  <tr>
                    <th scope="col">{C("colItem")}</th>
                    <th scope="col">{C("colSite")}</th>
                    <th scope="col">{C("colGa4")}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.slug}>
                      <th scope="row">
                        <Link href={r.path}>
                          <bdi>{r.title}</bdi>
                        </Link>
                      </th>
                      <td>{n(r.siteViews)}</td>
                      <td>{n(r.ga4Views)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        );
      })}
    </section>
  );
}

export function VercelBlock({ data }: { data: VercelAnalytics }) {
  return (
    <section aria-labelledby="an-vercel" data-analytics-vercel={data.status}>
      <h2 id="an-vercel">{C("vercelHeading")}</h2>
      {data.status === "off" ? <p className="admin-hint">{C("vercelOff")}</p> : null}
      {data.status === "error" ? <p className="admin-hint" role="status">{C("vercelError")}</p> : null}
      {data.status === "ok" ? (
        <>
          <p className="admin-hint">{C("vercelIntro")}</p>
          <table className="admin-table">
            <caption>{C("vercelCaption")}</caption>
            <thead>
              <tr>
                <th scope="col">{C("vercelColRange")}</th>
                <th scope="col">{C("vercelColVisitors")}</th>
                <th scope="col">{C("vercelColPageviews")}</th>
              </tr>
            </thead>
            <tbody>
              {(["week", "month"] as const).map((r) => (
                <tr key={r}>
                  <th scope="row">{C(r === "week" ? "vercelRowWeek" : "vercelRowMonth")}</th>
                  <td>{n(data[r].visitors)}</td>
                  <td>{n(data[r].pageviews)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.topPaths.length ? (
            <table className="admin-table" tabIndex={0}>
              <caption>{C("vercelTopCaption")}</caption>
              <thead>
                <tr>
                  <th scope="col">{C("vercelColPath")}</th>
                  <th scope="col">{C("vercelColVisitors")}</th>
                  <th scope="col">{C("vercelColPageviews")}</th>
                </tr>
              </thead>
              <tbody>
                {data.topPaths.map((p) => (
                  <tr key={p.path}>
                    <th scope="row">
                      <bdi dir="ltr">{p.path}</bdi>
                    </th>
                    <td>{n(p.visitors)}</td>
                    <td>{n(p.pageviews)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>{C("noItems")}</p>
          )}
        </>
      ) : null}
    </section>
  );
}

export function NewsletterGrowth({ report }: { report: AnalyticsReport }) {
  const { active, weeks } = report.newsletter;
  return (
    <section aria-labelledby="an-nl">
      <h2 id="an-nl">{C("newsletterHeading")}</h2>
      <SourceNote state={report.sources.newsletter} />
      {active != null ? <p data-analytics-active={active}>{C("newsletterActive", { n: active })}</p> : null}
      {weeks.length ? (
        <table className="admin-table" tabIndex={0}>
          <caption>{C("newsletterCaption")}</caption>
          <thead>
            <tr>
              <th scope="col">{C("colWeek")}</th>
              <th scope="col">{C("colConfirmed")}</th>
              <th scope="col">{C("colUnsubscribed")}</th>
              <th scope="col">{C("colNet")}</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((w) => (
              <tr key={w.start}>
                <th scope="row">
                  <time dateTime={w.start}>{shortDay(w.start)}</time>–<time dateTime={w.end}>{shortDay(w.end)}</time>
                </th>
                <td>{n(w.confirmed)}</td>
                <td>{n(w.unsubscribed)}</td>
                <td>
                  <bdi dir="ltr">{num.format(w.confirmed - w.unsubscribed)}</bdi>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
    </section>
  );
}

export function CommentActivity({ report }: { report: AnalyticsReport }) {
  const { weeks, mostDiscussed } = report.comments;
  return (
    <section aria-labelledby="an-cm">
      <h2 id="an-cm">{C("commentsHeading")}</h2>
      <SourceNote state={report.sources.comments} />
      {report.stub ? <p>{C("noItems")}</p> : null}
      {weeks.length ? (
        <table className="admin-table" tabIndex={0}>
          <caption>{C("commentsCaption")}</caption>
          <thead>
            <tr>
              <th scope="col">{C("colWeek")}</th>
              {MODES.map((m) => (
                <th scope="col" key={m}>
                  {MODE_NAME[m]}
                </th>
              ))}
              <th scope="col">{C("colHidden")}</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((w) => (
              <tr key={w.start}>
                <th scope="row">
                  <time dateTime={w.start}>{shortDay(w.start)}</time>–<time dateTime={w.end}>{shortDay(w.end)}</time>
                </th>
                {MODES.map((m) => (
                  <td key={m}>{n(w.visible[m])}</td>
                ))}
                <td>{n(w.hidden)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {mostDiscussed.length ? (
        <>
          <h3 id="an-cm-top">{C("mostDiscussed")}</h3>
          <ol aria-labelledby="an-cm-top">
            {mostDiscussed.map((c) => (
              <li key={`${c.mode}/${c.slug}`}>
                <bdi>{c.title}</bdi> ({MODE_NAME[c.mode]}): {n(c.count)}
              </li>
            ))}
          </ol>
        </>
      ) : null}
    </section>
  );
}
