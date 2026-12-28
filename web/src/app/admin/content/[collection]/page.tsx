import { notFound } from "next/navigation";
import AdminBlocked from "@/components/admin/AdminBlocked";
import AdminNav from "@/components/admin/AdminNav";
import CollectionList, { type ListResult } from "@/components/admin/cms/list/CollectionList";
import { adminMetadata, adminPage } from "@/lib/admin-guard";
import { getCollection } from "@/lib/cms/collections";
import { CMS_COPY } from "@/lib/cms/copy";
import { listPage, parseListQuery } from "@/lib/cms/list";
import { loadRows, readLabels, type Labels } from "@/lib/cms/rows";
import { commitUrl } from "@/lib/content-store";
import { appSecret } from "@/lib/config";
import { makeCsrfToken } from "@/lib/csrf";
import { isEditorEnabled } from "@/lib/editor";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ collection: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props) {
  const c = getCollection((await params).collection);
  return adminMetadata(c ? CMS_COPY.list.metaTitle(c.label) : CMS_COPY.overview.metaTitle);
}

const pick = (v: string | string[] | undefined, re: RegExp): string | undefined => {
  const s = Array.isArray(v) ? v[0] : v;
  return s && re.test(s) ? s : undefined;
};

/** One collection's list view (G23). The allowlist runs first, so an unknown key tells a non-admin nothing. */
export default async function CollectionPage({ params, searchParams }: Props) {
  const { collection } = await params;
  const c = getCollection(collection);
  const gate = await adminPage(c ? `/admin/content/${c.key}/` : "/admin/content/");
  if (gate.kind !== "ok") return <AdminBlocked gate={gate} />;
  if (!c) notFound();
  const sp = await searchParams;
  const q = parseListQuery(c, sp);
  const nav = <AdminNav current={`collection:${c.key}`} name={gate.session.user.name} />;
  let rows;
  let labels: Labels;
  try {
    rows = await loadRows(c);
    labels = readLabels();
  } catch (e) {
    return (
      <main className="admin-main">
        {nav}
        <h1>{c.label}</h1>
        <p className="admin-notice" role="alert">
          {CMS_COPY.overview.storeError} <bdi dir="ltr">{e instanceof Error ? e.message : "unknown"}</bdi>.{" "}
          {CMS_COPY.overview.storeErrorFix}
        </p>
      </main>
    );
  }
  const editable = isEditorEnabled();
  const secret = appSecret();
  const csrf = editable && secret && c.bulk.length > 0 ? makeCsrfToken(secret, gate.session.user.uid) : null;
  const result: ListResult = {
    done: pick(sp.done, /^[a-zA-Z]{1,20}$/),
    res: pick(sp.res, /^[a-z:,0-9-]{1,300}$/),
    stuck: pick(sp.stuck, /^[a-z0-9/,-]{1,2000}$/),
    error: pick(sp.error, /^[a-z-]{1,40}$/),
    index: pick(sp.index, /^failed$/),
    commit: commitUrl(pick(sp.commit, /^[0-9a-f]{40}$/)) ?? undefined,
  };
  return (
    <main className="admin-main cms">
      {nav}
      {!editable ? (
        <p className="admin-notice" role="status">
          {CMS_COPY.overview.readOnly}
        </p>
      ) : null}
      <CollectionList c={c} page={listPage(c, rows, q)} q={q} labels={labels} csrf={csrf} editable={editable} result={result} />
    </main>
  );
}
