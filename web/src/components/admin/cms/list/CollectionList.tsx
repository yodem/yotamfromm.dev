// The collection list view (G23): filters (GET, works without JS), saved filters, the bulk bar and a dense table
// with sortable columns, status chips and cover thumbnails, then cursor pagination. Server component.
import Link from "next/link";
import { ModeIcon, TypeIcon } from "@/components/admin/icons";
import { MODE_NAME, TYPE_NAME } from "@/components/admin/labels";
import type { Collection } from "@/lib/cms/collections";
import { CMS_COPY } from "@/lib/cms/copy";
import { EDITOR_COPY } from "@/lib/cms/editor/copy";
import { listShape, queryParams, type ListPage, type ListQuery, type Row, type SortKey } from "@/lib/cms/list";
import type { Labels } from "@/lib/cms/rows";
import { cvFactHeld } from "@/lib/cms/schemas";
import { MODES, TYPES } from "@/lib/schema";
import { TOPIC_STATUSES } from "@/lib/topics/schema";
import { BulkLive, SelectAll } from "./ListControls";
import SavedFilters from "./SavedFilters";

const L = CMS_COPY.list;
const B = CMS_COPY.bulk;
const R = CMS_COPY.result;
const S = CMS_COPY.status;
const EC = EDITOR_COPY;

export interface ListResult {
  done?: string;
  res?: string;
  stuck?: string;
  error?: string;
  index?: string;
  /** Commit page of the bulk save (built server-side from a 40-hex sha). */
  commit?: string;
}

interface Column {
  key: string;
  label: string;
  sort?: SortKey;
  cell: (r: Row) => React.ReactNode;
  /** The title column wraps; the others stay on one line. */
  wide?: boolean;
}

const Chip = ({ status }: { status?: string }) =>
  status ? (
    <span className="cms-chip" data-status={status}>
      {S[status] ?? status}
    </span>
  ) : null;

const Day = ({ d }: { d?: string }) => (d ? <time dateTime={d}>{d}</time> : null);

function columns(c: Collection, labels: Labels): Column[] {
  const cat = (s?: string) => (s ? <bdi>{labels.categories[s]?.he ?? s}</bdi> : null);
  const ser = (s?: string) => (s ? <bdi>{labels.series[s]?.he ?? s}</bdi> : null);
  const modes = (r: Row) => (r.modes ?? (r.mode ? [r.mode] : [])).map((m) => MODE_NAME[m]).join(", ");
  const title: Column = {
    key: "title",
    label: c.source === "cv" ? CMS_COPY.list.title : L.title,
    sort: "title",
    wide: true,
    cell: (r) => (
      <>
        {r.href ? (
          <Link href={r.href} className="cms-title">
            <bdi>{r.title}</bdi>
          </Link>
        ) : (
          <bdi className="cms-title">{r.title}</bdi>
        )}
        {r.sample ? <span className="cms-chip" data-status="sample">{L.sample}</span> : null}
        {c.source === "items" && r.mode ? (
          <span className="adm-row-mode">
            <ModeIcon mode={r.mode} />
            <span className="adm-mode-chip">{MODE_NAME[r.mode]}</span>
          </span>
        ) : null}
        {c.source === "items" ? (
          <span className="cms-slug" dir="ltr">
            {r.id.split("/")[1]}
          </span>
        ) : null}
      </>
    ),
  };
  switch (c.source) {
    case "items":
      return [
        {
          key: "cover",
          label: L.cover,
          cell: (r) => (r.cover ? <img className="cms-thumb" src={r.cover} alt="" width={64} height={36} loading="lazy" decoding="async" /> : <span className="cms-thumb cms-thumb-empty" aria-hidden="true" />),
        },
        title,
        {
          key: "type",
          label: L.type,
          sort: "type",
          cell: (r) =>
            r.type ? (
              <span className="adm-type">
                <TypeIcon type={r.type} />
                {TYPE_NAME[r.type]}
              </span>
            ) : null,
        },
        { key: "status", label: L.status, sort: "status", cell: (r) => <Chip status={r.status} /> },
        { key: "category", label: L.category, sort: "category", cell: (r) => cat(r.category) },
        { key: "series", label: L.series, sort: "series", cell: (r) => ser(r.series) },
        { key: "date", label: L.date, sort: "date", cell: (r) => <Day d={r.date} /> },
      ];
    case "labels":
      return [
        title,
        { key: "slug", label: L.slug, cell: (r) => <span dir="ltr">{r.id}</span> },
        { key: "mode", label: L.mode, sort: "mode", cell: modes },
        { key: "count", label: L.count, sort: "count", cell: (r) => r.count },
      ];
    case "derived":
      return [title, { key: "mode", label: L.mode, cell: modes }, { key: "count", label: L.count, sort: "count", cell: (r) => r.count }];
    case "topics":
      return [
        title,
        { key: "mode", label: L.mode, sort: "mode", cell: modes },
        { key: "status", label: L.status, sort: "status", cell: (r) => <Chip status={r.status} /> },
        { key: "priority", label: L.priority, sort: "priority", cell: (r) => r.priority },
        { key: "date", label: L.date, sort: "date", cell: (r) => <Day d={r.date} /> },
      ];
    case "cv":
      return [
        title,
        { key: "category", label: L.cv, sort: "category", cell: (r) => <span dir="ltr">{r.category}</span> },
        { key: "status", label: L.status, sort: "status", cell: (r) => <Chip status={r.status} /> },
        {
          key: "flags",
          label: L.flags,
          cell: (r) =>
            r.flags?.length ? (
              <ul className="cms-flags">
                {r.flags.map((f) => (
                  <li key={f} dir="ltr">
                    {f}
                  </li>
                ))}
              </ul>
            ) : null,
        },
      ];
  }
}

function statusOptions(c: Collection): string[] {
  return c.source === "topics" ? [...TOPIC_STATUSES] : ["draft", "published"];
}

/** The table sits inside the bulk form only when bulk actions are on; otherwise it is a plain block. */
const BulkForm = ({ on, id, children }: { on: boolean; id: string; children: React.ReactNode }) =>
  on ? (
    <form id={id} className="cms-bulk" method="post" action="/api/admin/cms/bulk/">
      {children}
    </form>
  ) : (
    <div className="cms-bulk">{children}</div>
  );

export default function CollectionList({
  c,
  page,
  q,
  labels,
  csrf,
  editable,
  result,
}: {
  c: Collection;
  page: ListPage;
  q: ListQuery;
  labels: Labels;
  /** null: bulk actions are off here (not local, or the collection has none). */
  csrf: string | null;
  /** The local editor is on: "create new entry" links show. */
  editable: boolean;
  result: ListResult;
}) {
  const base = `/admin/content/${c.key}/`;
  const shape = listShape(c);
  const cols = columns(c, labels);
  const href = (over: Partial<ListQuery>) => {
    const p = queryParams(c, q, over).toString();
    return p ? `${base}?${p}` : base;
  };
  const mode = c.filter.mode;
  const catOptions = Object.entries(labels.categories).filter(([, l]) => !mode || l.modes.includes(mode));
  const serOptions = Object.entries(labels.series).filter(([, l]) => !mode || l.mode === mode);
  const types = c.filter.types ?? TYPES;
  const bulkOn = csrf !== null && c.bulk.length > 0;
  const formId = `cms-bulk-${c.key}`;
  const searchId = `cms-q-${c.key}`;
  const back = queryParams(c, { ...q, cursor: undefined }).toString();
  const heldDrafts = c.source === "cv" && bulkOn ? page.rows.filter((r) => r.status === "draft" && cvFactHeld(r.flags ?? [])) : [];
  const has = (f: (typeof shape.filters)[number]) => shape.filters.includes(f);

  return (
    <>
      <header className="cms-head">
        <div>
          <h1 className="adm-title">
            {c.filter.mode ? <ModeIcon mode={c.filter.mode} /> : null}
            <span>{c.label}</span>
          </h1>
          <p className="admin-hint">{L.total(page.total)}</p>
        </div>
        {c.create.length && editable ? (
          <ul className="cms-create" aria-label={L.create}>
            {c.create.map((t, i) => (
              <li key={`${t.mode}-${t.type}`}>
                {/* One primary action per page: the first template; the others are plain buttons. */}
                <Link className={i === 0 ? "cms-button cms-button-primary" : "cms-button"} href={`/admin/content/${c.key}/new/?type=${encodeURIComponent(t.type)}`}>
                  {t.label}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </header>

      {result.error || result.done ? (
        <div id="cms-result" className="admin-notice" role={result.error ? "alert" : "status"} tabIndex={-1}>
          {result.error ? (
            <p>{R.error[result.error] ?? R.error.invalid}</p>
          ) : (
            <>
              <p className="cms-subhead">{R.heading}</p>
              <ul className="cms-result-list">
                {(result.res ?? "")
                  .split(",")
                  .map((p) => p.split(":"))
                  .filter(([k, n]) => k && R.outcome[k] && /^\d+$/.test(n ?? ""))
                  .map(([k, n]) => (
                    <li key={k}>
                      {R.outcome[k]}: {n}
                    </li>
                  ))}
              </ul>
              {result.commit ? (
                <p>
                  {EC.liveSoon}{" "}
                  <a href={result.commit} target="_blank" rel="noopener noreferrer">
                    {EC.viewCommit}
                  </a>
                </p>
              ) : null}
              {result.stuck ? (
                <p>
                  {R.stuck}{" "}
                  <bdi dir="ltr">{result.stuck.split(",").filter((s) => /^[a-z0-9/-]{1,200}$/.test(s)).join(", ")}</bdi>
                </p>
              ) : null}
            </>
          )}
        </div>
      ) : null}

      <div className="cms-tools">
        <form className="cms-filters" method="get" action={base} role="search" aria-label={L.filters}>
          <div className="cms-field cms-field-search">
            <label htmlFor={searchId}>{L.search}</label>
            <input id={searchId} type="search" name="q" defaultValue={q.q} dir="auto" maxLength={200} aria-describedby={`${searchId}-hint`} />
            <span id={`${searchId}-hint`} className="admin-hint">
              {L.searchHint}
            </span>
          </div>
          {has("mode") ? (
            <div className="cms-field">
              <label htmlFor={`cms-mode-${c.key}`}>{L.mode}</label>
              <select id={`cms-mode-${c.key}`} name="mode" defaultValue={q.mode ?? ""}>
                <option value="">{L.any}</option>
                {MODES.map((m) => (
                  <option key={m} value={m}>
                    {MODE_NAME[m]}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          {has("type") && types.length > 1 ? (
            <div className="cms-field">
              <label htmlFor={`cms-type-${c.key}`}>{L.type}</label>
              <select id={`cms-type-${c.key}`} name="type" defaultValue={q.type ?? ""}>
                <option value="">{L.any}</option>
                {types.map((t) => (
                  <option key={t} value={t}>
                    {TYPE_NAME[t]}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          {has("status") ? (
            <div className="cms-field">
              <label htmlFor={`cms-status-${c.key}`}>{L.status}</label>
              <select id={`cms-status-${c.key}`} name="status" defaultValue={q.status ?? ""}>
                <option value="">{L.any}</option>
                {statusOptions(c).map((s) => (
                  <option key={s} value={s}>
                    {S[s] ?? s}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          {has("category") ? (
            <div className="cms-field">
              <label htmlFor={`cms-category-${c.key}`}>{L.category}</label>
              <select id={`cms-category-${c.key}`} name="category" defaultValue={q.category ?? ""}>
                <option value="">{L.any}</option>
                {catOptions.map(([slug, l]) => (
                  <option key={slug} value={slug}>
                    {l.he}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          {has("series") ? (
            <div className="cms-field">
              <label htmlFor={`cms-series-${c.key}`}>{L.series}</label>
              <select id={`cms-series-${c.key}`} name="series" defaultValue={q.series ?? ""}>
                <option value="">{L.any}</option>
                <option value="none">{L.noSeries}</option>
                {serOptions.map(([slug, l]) => (
                  <option key={slug} value={slug}>
                    {l.he}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          {has("date") ? (
            <>
              <div className="cms-field">
                <label htmlFor={`cms-from-${c.key}`}>{L.from}</label>
                <input id={`cms-from-${c.key}`} type="date" name="from" defaultValue={q.from ?? ""} />
              </div>
              <div className="cms-field">
                <label htmlFor={`cms-to-${c.key}`}>{L.to}</label>
                <input id={`cms-to-${c.key}`} type="date" name="to" defaultValue={q.to ?? ""} />
              </div>
            </>
          ) : null}
          <div className="cms-field">
            <label htmlFor={`cms-limit-${c.key}`}>{L.perPage}</label>
            <select id={`cms-limit-${c.key}`} name="limit" defaultValue={String(q.limit)}>
              {[25, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          {q.sort !== shape.defaultSort ? <input type="hidden" name="sort" value={q.sort} /> : null}
          {q.dir !== shape.defaultDir ? <input type="hidden" name="dir" value={q.dir} /> : null}
          <div className="cms-filter-actions">
            <button type="submit" className="cms-button">
              {L.apply}
            </button>
            <Link href={base} className="cms-button cms-button-quiet">
              {L.reset}
            </Link>
          </div>
        </form>
        <SavedFilters collection={c.key} base={base} copy={CMS_COPY.saved} />
      </div>

      {page.cursorReset ? (
        <p className="admin-notice" role="status">
          {L.cursorReset}
        </p>
      ) : null}

      <BulkForm on={bulkOn} id={formId}>
        {bulkOn ? (
          <fieldset className="cms-bulkbar">
            <legend>{B.legend}</legend>
            <input type="hidden" name="csrf" value={csrf!} />
            <input type="hidden" name="collection" value={c.key} />
            <input type="hidden" name="return" value={back} />
            <div className="cms-field">
              <label htmlFor={`${formId}-action`}>{B.action}</label>
              <select id={`${formId}-action`} name="action" required defaultValue="">
                <option value="" disabled>
                  {B.choose}
                </option>
                {c.bulk.map((a) => (
                  <option key={a} value={a}>
                    {B[a]}
                  </option>
                ))}
              </select>
            </div>
            {c.bulk.includes("setCategory") ? (
              <div className="cms-field">
                <label htmlFor={`${formId}-category`}>{B.setCategory}</label>
                <select id={`${formId}-category`} name="category" defaultValue={catOptions[0]?.[0] ?? ""}>
                  {catOptions.map(([slug, l]) => (
                    <option key={slug} value={slug}>
                      {l.he}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            {c.bulk.includes("setSeries") ? (
              <div className="cms-field">
                <label htmlFor={`${formId}-series`}>{B.setSeries}</label>
                <select id={`${formId}-series`} name="series" defaultValue={serOptions[0]?.[0] ?? ""}>
                  {serOptions.map(([slug, l]) => (
                    <option key={slug} value={slug}>
                      {l.he}
                    </option>
                  ))}
                  <option value="">{B.removeSeries}</option>
                </select>
              </div>
            ) : null}
            <button type="submit" className="cms-button cms-button-primary">
              {B.apply}
            </button>
            <BulkLive formId={formId} searchId={searchId} selected={L.selected} confirmTrash={B.confirmTrash} noneSelected={B.noneSelected} />
            {c.bulk.includes("trash") ? <p className="admin-hint cms-bulk-note">{B.trashNote}</p> : null}
            {c.source === "cv" ? <p className="admin-hint cms-bulk-note">{B.heldNote}</p> : null}
          </fieldset>
        ) : c.bulk.length > 0 ? (
          <p className="admin-hint">{B.readOnly}</p>
        ) : null}

        {page.total === 0 ? (
          <p role="status">{q.q || q.mode || q.type || q.status || q.category || q.series || q.from || q.to ? L.empty : L.emptyAll}</p>
        ) : (
          <div className="cms-table-wrap">
            <table className="cms-table">
              <caption className="cms-caption">
                {L.caption(c.label)} · {L.shown(page.rows.length, page.total)}
              </caption>
              <thead>
                <tr>
                  {bulkOn ? (
                    // A <td>, not a <th>: the cell holds only a control (axe empty-table-header); the row boxes carry their own labels.
                    <td className="cms-col-check">
                      <SelectAll formId={formId} label={L.selectAll} />
                    </td>
                  ) : null}
                  {cols.map((col) => {
                    const active = col.sort && q.sort === col.sort;
                    return (
                      <th
                        key={col.key}
                        scope="col"
                        className={col.wide ? "cms-col-wide" : undefined}
                        aria-sort={active ? (q.dir === "asc" ? "ascending" : "descending") : undefined}
                      >
                        {col.sort ? (
                          <Link
                            href={href({ sort: col.sort, dir: active && q.dir === "asc" ? "desc" : "asc", cursor: undefined })}
                            aria-label={L.sortBy(col.label)}
                            className="cms-sort"
                            data-dir={active ? q.dir : undefined}
                          >
                            {col.label}
                          </Link>
                        ) : (
                          col.label
                        )}
                      </th>
                    );
                  })}
                  {heldDrafts.length ? <th scope="col">{L.detail}</th> : null}
                </tr>
              </thead>
              <tbody>
                {page.rows.map((r) => (
                  <tr key={r.id} data-status={r.status}>
                    {bulkOn ? (
                      <td className="cms-col-check">
                        <input type="checkbox" className="cms-check" name="id" value={r.id} aria-label={L.select(r.title)} />
                      </td>
                    ) : null}
                    {cols.map((col) => (
                      <td key={col.key} className={col.wide ? "cms-col-wide" : undefined}>
                        {col.cell(r)}
                      </td>
                    ))}
                    {heldDrafts.length ? (
                      <td>
                        {heldDrafts.includes(r) ? (
                          <button
                            type="submit"
                            form={`cms-check-${r.id}`}
                            data-single="1"
                            className="cms-button"
                            aria-label={B.publishCheckedLabel(r.id)}
                          >
                            {B.publishChecked}
                          </button>
                        ) : null}
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </BulkForm>

      {heldDrafts.map((r) => (
        <form key={r.id} id={`cms-check-${r.id}`} method="post" action="/api/admin/cms/bulk/" hidden>
          <input type="hidden" name="csrf" value={csrf!} />
          <input type="hidden" name="collection" value={c.key} />
          <input type="hidden" name="action" value="publish" />
          <input type="hidden" name="id" value={r.id} />
          <input type="hidden" name="checked" value="1" />
          <input type="hidden" name="return" value={back} />
        </form>
      ))}

      {page.continued || page.next ? (
        <nav className="cms-pager" aria-label={L.pages}>
          {page.continued ? (
            <Link href={href({ cursor: undefined })} className="cms-button cms-button-quiet">
              {L.first}
            </Link>
          ) : null}
          {page.next ? (
            <Link href={href({ cursor: page.next })} className="cms-button" rel="next">
              {L.next}
            </Link>
          ) : null}
        </nav>
      ) : null}
    </>
  );
}
