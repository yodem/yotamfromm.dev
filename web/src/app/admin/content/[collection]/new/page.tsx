import AdminBlocked from "@/components/admin/AdminBlocked";
import EditorPage, { EditorFrame } from "@/components/admin/cms/editor/EditorPage";
import { adminMetadata, adminPage } from "@/lib/admin-guard";
import { EDITOR_COPY as T } from "@/lib/cms/editor/copy";
import { loadCreate } from "@/lib/cms/editor/load";
import { appSecret } from "@/lib/config";
import { makeCsrfToken } from "@/lib/csrf";
import { isEditorEnabled } from "@/lib/editor";

export const dynamic = "force-dynamic";
export const generateMetadata = () => adminMetadata("ניהול: פוסט חדש");

/** "Create new entry": /admin/content/<collection>/new/[?type=<type>] — a template per type, then the editor (G23). */
export default async function NewEntry({
  params,
  searchParams,
}: {
  params: Promise<{ collection: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { collection } = await params;
  const gate = await adminPage(`/admin/content/${encodeURIComponent(collection)}/new/`);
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
  const q = await searchParams;
  const type = typeof q.type === "string" ? q.type : undefined;
  return <EditorPage load={loadCreate(collection, type)} name={name} csrf={makeCsrfToken(secret, gate.session.user.uid)} />;
}
