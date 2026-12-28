import AdminBlocked from "@/components/admin/AdminBlocked";
import AdminNav from "@/components/admin/AdminNav";
import { adminMetadata, adminPage } from "@/lib/admin-guard";
import { appSecret, isMailConfigured } from "@/lib/config";
import { makeCsrfToken } from "@/lib/csrf";
import { getMailer, isMailLive, stubOutbox } from "@/lib/email";
import { getPublished } from "@/lib/items";
import { buildDigestPreview } from "@/lib/newsletter/preview";
import { getNewsletterStore } from "@/lib/newsletter/store";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";
export const generateMetadata = () => adminMetadata("ניהול: ניוזלטר");

const DONE: Record<string, string> = {
  paused: "הניוזלטר הושהה. שום מייל לא יישלח עד שתחדשו אותו.",
  resumed: "הניוזלטר חודש. התקציר הבא יישלח ביום ראשון.",
  sent: "התקציר של השבוע נשלח.",
  "already-sent": "התקציר של השבוע כבר נשלח, ולכן לא נשלח שוב.",
  empty: "אין פריטים חדשים השבוע, ולכן לא נשלח דבר.",
  "no-recipients": "אין עדיין מנויים פעילים, לכן לא נשלח דבר.",
  failed: "השליחה נכשלה: אף מייל לא יצא. אפשר לנסות שוב, והשליחה תמשיך מאותה נקודה.",
  partial: "התקציר נשלח רק לחלק מהנמענים. שליחה חוזרת תגיע רק למי שעוד לא קיבל.",
  "in-progress": "שליחה של התקציר כבר רצה עכשיו. נסו שוב בעוד כמה דקות.",
};

/** A count from the query string: digits only, up to 6, else 0. */
const num = (v: string | undefined): number => (/^\d{1,6}$/.test(v ?? "") ? Number(v) : 0);

export default async function AdminNewsletter({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const gate = await adminPage("/admin/newsletter/"); // signed out → sign-in; not the admin → 403 view
  if (gate.kind !== "ok") return <AdminBlocked gate={gate} />;
  const session = gate.session;
  const nav = <AdminNav current="newsletter" name={session.user.name} />;
  const q = await searchParams;
  const store = await getNewsletterStore().catch(() => null);
  const secret = appSecret();
  if (!store || !secret) {
    return (
      <main className="admin-main">
        {nav}
        <h1>ניוזלטר</h1>
        <p className="admin-notice" role="status">הניוזלטר עוד לא הוגדר בשרת הזה. כדי להפעיל אותו, הגדירו DATABASE_URL ו-AUTH_SECRET.</p>
      </main>
    );
  }
  const [counts, paused, activatable] = await Promise.all([store.counts(), store.isPaused(), store.countActivatable()]);
  const mail = isMailConfigured();
  const live = isMailLive();
  const csrf = makeCsrfToken(secret, session.user.uid);
  const preview = buildDigestPreview(getPublished(), new Date(), siteUrl());
  // Local runs only (E2E_STUB=1, never on Vercel): the stub mailer keeps what it "sent" in memory; showing it here
  // lets the admin follow a welcome or unsubscribe link without a real mailbox. Admin-only, like this page.
  const outbox = getMailer()?.kind === "stub" ? stubOutbox().slice(-20).reverse() : null;

  return (
    <main className="admin-main">
      {nav}
      <h1>ניוזלטר</h1>
      {q.done === "activated" ? (
        <>
          <p className="admin-notice" role="status">
            אושרו: {num(q.n)}, מיילי קבלת פנים שנשלחו: {num(q.w)}
            {num(q.left) > 0 ? ` · נותרו: ${num(q.left)} · לחצו שוב` : ""}
          </p>
        </>
      ) : q.done && DONE[q.done] ? (
        <p className="admin-notice" role="status">{DONE[q.done]}</p>
      ) : null}

      <section aria-labelledby="nl-subscribers">
        <h2 id="nl-subscribers">מנויים</h2>
        <p>רשימה אחת לכל התוכן. כאן מוצגים מספרים בלבד, לא כתובות.</p>
        {activatable > 0 ? (
          live ? (
            <form method="post" action="/api/admin/newsletter/">
              <input type="hidden" name="csrf" value={csrf} />
              <button type="submit" name="intent" value="activate-pending" disabled={!mail}>
                אישור הממתינים ({activatable})
              </button>
              <p className="admin-hint">כל ממתין יקבל מייל קבלת פנים ויתחיל לקבל את התקציר השבועי.</p>
            </form>
          ) : (
            <p className="admin-hint">הממתינים יאושרו וימיילו להם כשהניוזלטר יעלה לאוויר (NEWSLETTER_LIVE=1).</p>
          )
        ) : null}
        <dl className="admin-counts">
          <dt>פעילים</dt>
          <dd data-count="active">{counts.active}</dd>
          <dt>ממתינים לאישור</dt>
          <dd data-count="pending">{counts.pending}</dd>
          <dt>השהו את המנוי</dt>
          <dd data-count="paused">{counts.paused}</dd>
          <dt>הסירו את עצמם</dt>
          <dd data-count="unsubscribed">{counts.unsubscribed}</dd>
        </dl>
      </section>

      <section aria-labelledby="nl-state">
        <h2 id="nl-state">שליחה</h2>
        <p role="status">{paused ? "הניוזלטר מושהה: שום תקציר לא יישלח." : "הניוזלטר פעיל: תקציר נשלח כל יום ראשון, רק בשבוע שיש בו משהו חדש."}</p>
        <form method="post" action="/api/admin/newsletter/">
          <input type="hidden" name="csrf" value={csrf} />
          <button type="submit" name="intent" value={paused ? "resume" : "pause"}>
            {paused ? "חידוש הניוזלטר" : "השהיית הניוזלטר"}
          </button>
        </form>
        <form method="post" action="/api/admin/newsletter/">
          <input type="hidden" name="csrf" value={csrf} />
          <button
            type="submit"
            name="intent"
            value="send"
            disabled={!mail || paused || preview.count === 0}
            aria-describedby="nl-send-hint"
          >
            שליחת התקציר עכשיו
          </button>
          <p id="nl-send-hint" className="admin-hint">
            {!mail
              ? "השליחה כבויה: RESEND_API_KEY לא הוגדר בשרת הזה."
              : paused
                ? "השליחה כבויה כל עוד הניוזלטר מושהה."
                : preview.count === 0
                  ? "אין מה לשלוח השבוע."
                  : "שולח את התקציר של השבוע לכל המנויים הפעילים, פעם אחת בשבוע לכל היותר."}
          </p>
        </form>
      </section>

      <section aria-labelledby="nl-preview">
        <h2 id="nl-preview">התקציר של השבוע ({preview.week})</h2>
        {preview.count === 0 ? (
          <p role="status">אין פריטים חדשים השבוע, ולכן לא יישלח תקציר.</p>
        ) : "html" in preview ? (
          <>
            <p>
              נושא: <bdi>{preview.subject}</bdi> · {preview.count === 1 ? "פריט אחד" : `${preview.count} פריטים`}
            </p>
            <iframe title="תצוגה מקדימה של מייל התקציר" sandbox="" srcDoc={preview.html} className="admin-email-preview" />
          </>
        ) : null}
      </section>

      {outbox ? (
        <section aria-labelledby="nl-outbox">
          <h2 id="nl-outbox">דואר מקומי (מדומה)</h2>
          <p>השרת הזה רץ עם שולח מדומה: שום מייל לא יוצא באמת. אלה המיילים האחרונים ש&quot;נשלחו&quot;, החדש ביותר ראשון.</p>
          {outbox.length === 0 ? (
            <p role="status">עוד לא נשלח דבר.</p>
          ) : (
            <ol className="admin-outbox">
              {outbox.map((m, i) => (
                <li key={`${m.at}-${i}`} data-mail-subject={m.subject}>
                  <p>
                    <time dateTime={m.at}>{m.at}</time> · <bdi>{m.subject}</bdi> · אל: <bdi dir="ltr">{m.to.join(", ")}</bdi>
                  </p>
                  <pre className="admin-outbox-text" dir="auto">
                    {m.text}
                  </pre>
                </li>
              ))}
            </ol>
          )}
        </section>
      ) : null}
    </main>
  );
}
