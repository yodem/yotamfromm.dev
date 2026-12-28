// Admin → Analytics → Agents & exports (r6 G28): agent fetches of /llms.txt, /llms-full.txt and the .md twins, and
// every export-panel action, per page, per format and per user-agent family, over the last 7 or 30 days. Counts
// only: no IP, no user agent, no visitor key is shown or stored here (lib/views/exports.ts).
import Link from "next/link";
import AdminBlocked from "@/components/admin/AdminBlocked";
import AdminNav from "@/components/admin/AdminNav";
import { ADMIN_AGENTS_COPY as C } from "@/lib/agents/copy";
import { loadAgentsReport, type AgentsRange, type Tally } from "@/lib/agents/report";
import { adminMetadata, adminPage } from "@/lib/admin-guard";

export const dynamic = "force-dynamic";

export const generateMetadata = () => adminMetadata(C.metaTitle);

const number = new Intl.NumberFormat("he-IL");

function TallyTable({ id, title, keyHead, rows, label }: { id: string; title: string; keyHead: string; rows: Tally[]; label?: (k: string) => string }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {rows.length === 0 ? (
        <p className="admin-hint">{C.empty}</p>
      ) : (
        <table className="admin-table">
          <thead>
            <tr>
              <th scope="col">{keyHead}</th>
              <th scope="col">{C.colHits}</th>
              <th scope="col">{C.colVisitors}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <th scope="row">
                  <span dir="auto">{label ? label(r.key) : r.key}</span>
                </th>
                <td>{number.format(r.hits)}</td>
                <td>{number.format(r.visitors)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

const kindLabel = (k: string) => C.kinds[k] ?? k;
const familyLabel = (k: string) => C.families[k] ?? k;
const pageLabel = (k: string) => {
  try {
    return decodeURIComponent(k);
  } catch {
    return k;
  }
};

export default async function AdminAgents({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const gate = await adminPage("/admin/analytics/agents/");
  if (gate.kind !== "ok") return <AdminBlocked gate={gate} />;
  const q = await searchParams;
  const range: AgentsRange = q.range === "month" ? "month" : "week";
  const report = await loadAgentsReport(range);

  return (
    <main className="admin-main" data-agents-range={range}>
      <AdminNav current="analytics:agents" name={gate.session.user.name} />
      <h1>{C.title}</h1>
      <p>{C.intro}</p>
      <p>
        <Link href="/admin/analytics/">{C.back}</Link>
      </p>
      <nav aria-label={C.range}>
        <ul className="admin-summary">
          {(["week", "month"] as const).map((r) => (
            <li key={r}>
              <Link href={`/admin/analytics/agents/?range=${r}`} aria-current={r === range ? "page" : undefined}>
                {C[r]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {report.state === "not-configured" ? <p className="admin-hint">{C.notConfigured}</p> : null}
      {report.state === "unavailable" ? (
        <p className="admin-hint" role="status">
          {C.unavailable}
        </p>
      ) : null}
      {report.state === "ok" ? (
        <>
          <TallyTable id="ag-kind" title={C.byKind} keyHead={C.colKind} rows={report.byKind} label={kindLabel} />
          <TallyTable id="ag-family" title={C.byFamily} keyHead={C.colFamily} rows={report.byFamily} label={familyLabel} />
          <TallyTable id="ag-agent" title={C.byAgent} keyHead={C.colAgent} rows={report.byAgent} />
          <section aria-labelledby="ag-page">
            <h2 id="ag-page">{C.byPage}</h2>
            {report.byPageKind.length === 0 ? (
              <p className="admin-hint">{C.empty}</p>
            ) : (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">{C.colPage}</th>
                    <th scope="col">{C.colKind}</th>
                    <th scope="col">{C.colHits}</th>
                    <th scope="col">{C.colVisitors}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.byPageKind.map((r) => (
                    <tr key={`${r.key}|${r.kind}`}>
                      <th scope="row">
                        <span dir="ltr">{pageLabel(r.key)}</span>
                      </th>
                      <td>{kindLabel(r.kind)}</td>
                      <td>{number.format(r.hits)}</td>
                      <td>{number.format(r.visitors)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
          <TallyTable id="ag-day" title={C.byDay} keyHead={C.colDay} rows={report.byDay} />
          <section aria-labelledby="ag-day-family">
            <h2 id="ag-day-family">{C.byDayFamily}</h2>
            {report.byDayFamily.length === 0 ? (
              <p className="admin-hint">{C.empty}</p>
            ) : (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">{C.colDay}</th>
                    <th scope="col">{C.colFamily}</th>
                    <th scope="col">{C.colHits}</th>
                    <th scope="col">{C.colVisitors}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.byDayFamily.map((r) => (
                    <tr key={`${r.key}|${r.family}`}>
                      <th scope="row">{r.key}</th>
                      <td>{familyLabel(r.family)}</td>
                      <td>{number.format(r.hits)}</td>
                      <td>{number.format(r.visitors)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      ) : null}
    </main>
  );
}
