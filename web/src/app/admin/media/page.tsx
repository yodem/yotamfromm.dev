import AdminBlocked from "@/components/admin/AdminBlocked";
import { EditorFrame } from "@/components/admin/cms/editor/EditorPage";
import MediaBrowser from "@/components/admin/cms/media/MediaBrowser";
import { adminMetadata, adminPage } from "@/lib/admin-guard";
import { EDITOR_COPY as T, MEDIA_COPY as M } from "@/lib/cms/editor/copy";
import { appSecret } from "@/lib/config";
import { makeCsrfToken } from "@/lib/csrf";
import { isEditorEnabled } from "@/lib/editor";

export const dynamic = "force-dynamic";
export const generateMetadata = () => adminMetadata("ניהול: ספריית המדיה");

/** The Media Library (G23): browse, search, upload, and regenerate covers through the local image pipeline. */
export default async function MediaLibrary() {
  const gate = await adminPage("/admin/media/");
  if (gate.kind !== "ok") return <AdminBlocked gate={gate} />;
  const name = gate.session.user.name;
  const secret = appSecret();
  if (!isEditorEnabled() || !secret) {
    return (
      <EditorFrame name={name} title={M.title} current="media">
        <p className="cms-note" role="status">{T.localOnly}</p>
      </EditorFrame>
    );
  }
  return (
    <EditorFrame name={name} title={M.title} current="media">
      <p>{M.intro}</p>
      <MediaBrowser csrf={makeCsrfToken(secret, gate.session.user.uid)} />
    </EditorFrame>
  );
}
