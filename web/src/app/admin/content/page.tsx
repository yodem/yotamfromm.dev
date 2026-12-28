import Link from "next/link";
import AdminBlocked from "@/components/admin/AdminBlocked";
import AdminNav from "@/components/admin/AdminNav";
import { adminMetadata, adminPage } from "@/lib/admin-guard";
import { ModeIcon, TypeIcon } from "@/components/admin/icons";
import { MODE_NAME, TYPE_NAME } from "@/components/admin/labels";
import { COLLECTIONS, collectionOfItem } from "@/lib/cms/collections";
import { CMS_COPY } from "@/lib/cms/copy";
import type { Row } from "@/lib/cms/list";
import { loadRows, recentItems } from "@/lib/cms/rows";
import { isEditorEnabled } from "@/lib/editor";

export const dynamic = "force-dynamic";
export const generateMetadata = () => adminMetadata(CMS_COPY.overview.metaTitle);

const O = CMS_COPY.overview;

/** The Content Manager's front page (G23): every collection type with its counts and its "create" buttons. */
export default async function AdminContent(_: { searchParams: Promise<Record<string, string | undefined>> }) {
  const gate = await adminPage("/admin/content/"); // signed out → sign-in; not the admin → 403 view
  if (gate.kind !== "ok") return <AdminBlocked gate={gate} />;
  const editable = isEditorEnabled();
  let error: string | null = null;
  const counts = new Map<string, Row[]>();
  let recent: ReturnType<typeof recentItems> = [];
  try {
    for (const c of COLLECTIONS) counts.set(c.key, await loadRows(c));
    recent = recentItems();
  } catch (e) {
    error = e instanceof Error ? e.message : "unknown";
  }
  const n = (rows: Row[] | undefined, status?: string) =>
    rows ? (status ? rows.filter((r) => r.status === status).length : rows.length) : null;
  return (
    <main className="admin-main cms">
      <AdminNav current="content" name={gate.session.user.name} />
      <header className="cms-head">
        <div>
          <h1>{O.title}</h1>
          <p className="admin-hint">{O.lead}</p>
        </div>
      </header>
      {!editable ? (
        <p className="admin-notice" role="status">
          {O.readOnly}
        </p>
      ) : null}
      {error ? (
        <p className="admin-notice" role="alert">
          {O.storeError} <bdi dir="ltr">{error}</bdi>. {O.storeErrorFix}
        </p>
      ) : (
        <div className="cms-table-wrap">
          <table className="cms-table">
            <caption className="cms-caption">{O.caption}</caption>
            <thead>
              <tr>
                <th scope="col" className="cms-col-wide">
                  {O.colCollection}
                </th>
                <th scope="col">{O.colTotal}</th>
                <th scope="col">{O.colDrafts}</th>
                <th scope="col">{O.colPublished}</th>
                <th scope="col">{O.colCreate}</th>
              </tr>
            </thead>
            <tbody>
              {COLLECTIONS.map((c) => {
                const rows = counts.get(c.key);
                const staged = c.source === "items" || c.source === "cv";
                return (
                  <tr key={c.key}>
                    <td className="cms-col-wide">
                      <Link href={`/admin/content/${c.key}/`} className="cms-title adm-type">
                        {c.filter.mode ? <ModeIcon mode={c.filter.mode} /> : null}
                        {c.label}
                      </Link>
                    </td>
                    <td>{n(rows)}</td>
                    <td>{staged ? n(rows, "draft") : null}</td>
                    <td>{staged ? n(rows, "published") : null}</td>
                    <td>
                      {editable && c.create.length ? (
                        <ul className="cms-create">
                          {c.create.map((t) => (
                            <li key={`${t.mode}-${t.type}`}>
                              <Link className="cms-button" href={`/admin/content/${c.key}/new/?type=${encodeURIComponent(t.type)}`}>
                                {t.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {recent.length ? (
        <section aria-labelledby="cms-recent">
          <h2 id="cms-recent">{O.recent}</h2>
          <div className="cms-table-wrap">
            <table className="cms-table">
              <caption className="cms-caption">{O.recentCaption}</caption>
              <thead>
                <tr>
                  <th scope="col" className="cms-col-wide">
                    {CMS_COPY.list.title}
                  </th>
                  <th scope="col">{O.colCollection}</th>
                  <th scope="col">{CMS_COPY.list.mode}</th>
                  <th scope="col">{CMS_COPY.list.type}</th>
                  <th scope="col">{CMS_COPY.list.status}</th>
                  <th scope="col">{O.colChanged}</th>
                </tr>
              </thead>
              <tbody>
                {recent.map(({ row: r, changed }) => (
                  <tr key={r.id} data-status={r.status}>
                    <td className="cms-col-wide">
                      <Link href={r.href!} className="cms-title">
                        <bdi>{r.title}</bdi>
                      </Link>
                      {r.sample ? (
                        <span className="cms-chip" data-status="sample">
                          {CMS_COPY.list.sample}
                        </span>
                      ) : null}
                    </td>
                    <td>{r.mode && r.type ? collectionOfItem({ mode: r.mode, type: r.type })?.label : null}</td>
                    <td>
                      {r.mode ? (
                        <span className="adm-row-mode">
                          <ModeIcon mode={r.mode} />
                          <span className="adm-mode-chip">{MODE_NAME[r.mode]}</span>
                        </span>
                      ) : null}
                    </td>
                    <td>
                      {r.type ? (
                        <span className="adm-type">
                          <TypeIcon type={r.type} />
                          {TYPE_NAME[r.type]}
                        </span>
                      ) : null}
                    </td>
                    <td>
                      <span className="cms-chip" data-status={r.status}>
                        {CMS_COPY.status[r.status ?? ""] ?? r.status}
                      </span>
                    </td>
                    <td>
                      <time dateTime={changed}>{changed}</time>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </main>
  );
}
