import AdminBlocked from "@/components/admin/AdminBlocked";
import AdminNav from "@/components/admin/AdminNav";
import RemoveComment from "@/components/admin/RemoveComment";
import { adminMetadata, adminPage } from "@/lib/admin-guard";
import { appSecret } from "@/lib/config";
import { commentsEnabled } from "@/lib/comments/config";
import { makeCsrfToken } from "@/lib/csrf";
import { getCommentStore } from "@/lib/comments/store";

export const dynamic = "force-dynamic";
export const generateMetadata = () => adminMetadata("ניהול: תגובות");

const STATUS: Record<string, string> = { visible: "גלויה", removed: "הוסרה בידי המנהל", deleted: "נמחקה בידי הכותב" };
const when = (iso: string) => new Date(iso).toLocaleString("he-IL", { timeZone: "Asia/Jerusalem" });

export default async function AdminComments() {
  const gate = await adminPage("/admin/comments/"); // signed out → sign-in; not the admin → 403 view
  if (gate.kind !== "ok") return <AdminBlocked gate={gate} />;
  const session = gate.session;
  const store = commentsEnabled() ? await getCommentStore() : null;
  const secret = appSecret();
  if (!store || !secret) {
    return (
      <main className="admin-main">
        <AdminNav current="comments" name={session.user.name} />
        <h1>תגובות</h1>
        <p className="admin-notice" role="status">התגובות עוד לא הוגדרו בשרת הזה. כדי להפעיל אותן, הגדירו DATABASE_URL ו-AUTH_SECRET.</p>
      </main>
    );
  }
  const csrf = makeCsrfToken(secret, session.user.uid);
  const rows = await store.listRecent(100); // newest first
  return (
    <main className="admin-main">
      <AdminNav current="comments" name={session.user.name} />
      <h1>תגובות</h1>
      <p>100 התגובות האחרונות, החדשה ראשונה. הסרה מסתירה תגובה אחת מהאתר ושומרת מי הסיר, מתי ולמה.</p>
      {rows.length === 0 ? <p role="status">עוד אין תגובות.</p> : null}
      <ol className="admin-comments">
        {rows.map((c) => (
          <li key={c.id} data-status={c.status}>
            <article aria-labelledby={`comment-${c.id}`}>
              <h2 id={`comment-${c.id}`} className="admin-comment-head">
                תגובה {c.id} מאת <bdi>{c.authorName}</bdi>
              </h2>
              <dl className="admin-comment-meta">
                <dt>פריט</dt>
                <dd dir="ltr">
                  {c.mode}/{c.postSlug}
                </dd>
                <dt>נכתבה</dt>
                <dd>
                  <time dateTime={c.createdAt}>{when(c.createdAt)}</time>
                </dd>
                <dt>מצב</dt>
                <dd>{STATUS[c.status] ?? c.status}</dd>
                {c.status === "removed" ? (
                  <>
                    <dt>הסרה</dt>
                    <dd>
                      <bdi>{c.removedReason ?? ""}</bdi>
                      {c.removedBy ? (
                        <>
                          {" "}
                          · בידי <bdi dir="ltr">{c.removedBy}</bdi>
                        </>
                      ) : null}
                      {c.removedAt ? (
                        <>
                          {" "}
                          · <time dateTime={c.removedAt}>{when(c.removedAt)}</time>
                        </>
                      ) : null}
                    </dd>
                  </>
                ) : null}
              </dl>
              <p dir="auto" className="admin-comment-body">
                {c.body}
              </p>
              {c.status === "visible" ? <RemoveComment id={c.id} csrf={csrf} /> : null}
            </article>
          </li>
        ))}
      </ol>
    </main>
  );
}
