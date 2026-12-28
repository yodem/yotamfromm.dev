import AdminBlocked from "@/components/admin/AdminBlocked";
import EditorPage, { EditorFrame } from "@/components/admin/cms/editor/EditorPage";
import { adminMetadata, adminPage } from "@/lib/admin-guard";
import { EDITOR_COPY as T } from "@/lib/cms/editor/copy";
import { loadEdit } from "@/lib/cms/editor/load";
import { appSecret } from "@/lib/config";
import { commitUrl } from "@/lib/content-store";
import { makeCsrfToken } from "@/lib/csrf";
import { isEditorEnabled } from "@/lib/editor";

export const dynamic = "force-dynamic";
export const generateMetadata = () => adminMetadata("ניהול: עריכת פוסט");

/** The CMS entry editor for one item: /admin/content/<collection>/<slug>/ (G23). */
export default async function EditEntry({
  params,
  searchParams,
}: {
  params: Promise<{ collection: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { collection, id } = await params;
  const gate = await adminPage(`/admin/content/${encodeURIComponent(collection)}/${encodeURIComponent(id)}/`);
  if (gate.kind !== "ok") return <AdminBlocked gate={gate} />;
  const name = gate.session.user.name;
  const secret = appSecret();
  if (!isEditorEnabled() || !secret) {
    return (
      <EditorFrame name={name} title={T.editTitle}>
        <p className="cms-note" role="status">{T.localOnly}</p>
      </EditorFrame>
    );
  }
  const sp = await searchParams;
  const created = sp.created === "1";
  const commit = created ? (commitUrl(sp.commit) ?? undefined) : undefined; // built from CONTENT_GITHUB_REPO, only for a 40-hex sha
  return <EditorPage load={await loadEdit(collection, id)} name={name} csrf={makeCsrfToken(secret, gate.session.user.uid)} justCreated={created} justCommitUrl={commit} />;
}
