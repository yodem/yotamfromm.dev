import Link from "next/link";
import AdminBlocked from "@/components/admin/AdminBlocked";
import AdminNav from "@/components/admin/AdminNav";
import { MODE_NAME, STATUS_NAME, TYPE_NAME } from "@/components/admin/labels";
import Html from "@/components/Html";
import { adminMetadata, adminPage } from "@/lib/admin-guard";
import { ABSENT_VERSION, commitUrl, getContentStore } from "@/lib/content-store";
import { appSecret } from "@/lib/config";
import { makeCsrfToken } from "@/lib/csrf";
import { isEditorEnabled, itemVersion, readItemFrom } from "@/lib/editor";
import { coverUrl } from "@/lib/images/staged";
import { renderMarkdown } from "@/lib/markdown";
import { MODES, TYPES, type Item, type Mode } from "@/lib/schema";

export const dynamic = "force-dynamic";
export const generateMetadata = () => adminMetadata("ניהול: עריכת פריט");

// Each message says what went wrong and how to fix it.
const ERRORS: Record<string, string> = {
  invalid:
    "חלק מהשדות אינם תקינים, ולכן דבר לא נשמר. בדקו שהכותרת והקטגוריה מלאות, שהמזהה כתוב באותיות לטיניות קטנות, ספרות ומקפים, ושמספר החלק בסדרה הוא 1 ומעלה.",
  exists: "כבר יש פריט עם המזהה הזה באגף הזה. בחרו מזהה אחר, או פתחו את הפריט הקיים מרשימת התוכן.",
  missing: "הפריט הזה לא נמצא, אולי נמחק או שונה שמו. חזרו לרשימת התוכן ופתחו אותו משם.",
  conflict: "מישהו עדכן את האתר באותו רגע, ולכן דבר לא נשמר. פתחו את הפריט שוב, בדקו מה השתנה ונסו שוב.",
  write: "השמירה ל-GitHub נכשלה, ודבר לא נשמר. נסו שוב בעוד רגע.",
  safety: "הטקסט כולל משהו שאסור לפרסם (סיסמה, מפתח, כתובת פנימית וכדומה), ולכן השינויים לא נשמרו. חזרו אחורה בדפדפן, הסירו אותו ושמרו שוב. גם טיוטה נשמרת במאגר ציבורי.",
  cover: "תמונת השער לא הוסרה מהתיקייה הציבורית, ולכן הפריט לא הועבר לטיוטה ודבר לא נשמר. בדקו את ההרשאות של web/public/media ונסו שוב.",
};

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="admin-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="admin-hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export default async function EditItem({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const gate = await adminPage("/admin/content/item/"); // signed out → sign-in; not the admin → 403 view
  if (gate.kind !== "ok") return <AdminBlocked gate={gate} />;
  const session = gate.session;
  const nav = <AdminNav current="content" name={session.user.name} />;
  const secret = appSecret();
  if (!isEditorEnabled() || !secret) {
    return (
      <main className="admin-main">
        {nav}
        <h1>עריכת פריט</h1>
        <p className="admin-notice" role="status">עורך התוכן פועל במחשב המקומי (npm run dev), או באתר אחרי הגדרת CONTENT_GITHUB_TOKEN (docs/setup/publishing.md).</p>
      </main>
    );
  }
  const q = await searchParams;
  const mode: Mode = (MODES as readonly string[]).includes(q.mode ?? "") ? (q.mode as Mode) : "philosopher";
  let item: Item | undefined;
  let version = ABSENT_VERSION;
  let loadError = false;
  try {
    const store = getContentStore(); // the branch head on Vercel, not the deployed copy
    item = q.slug ? await readItemFrom(store, mode, q.slug) : undefined;
    if (item) version = await itemVersion(store, mode, item.slug); // the save is refused if the file changes meanwhile
  } catch {
    loadError = true;
  }
  const csrf = makeCsrfToken(secret, session.user.uid);
  const today = new Date().toISOString().slice(0, 10);
  const preview = item ? await renderMarkdown(item.body, "he") : "";
  const cover = coverUrl(item?.image?.src);
  const title = item ? "עריכת פריט" : `פריט חדש: ${MODE_NAME[mode]}`;

  return (
    <main className="admin-main">
      {nav}
      <h1>{title}</h1>
      <p>
        <Link href="/admin/content/">חזרה לרשימת התוכן</Link>
      </p>
      {q.saved ? (
        <p className="admin-notice" role="status">
          נשמר. {item?.status === "published" ? "הפריט מפורסם ויופיע באתר." : "הפריט נשאר טיוטה ואינו מופיע באתר."}
          {q.cover === "promoted" ? " תמונת השער הועתקה לתיקייה הציבורית (public/media)." : null}
          {q.cover === "withdrawn" ? " תמונת השער הוסרה מהתיקייה הציבורית; העותק המוצע נשאר." : null}
        </p>
      ) : null}
      {q.saved && commitUrl(q.commit) ? (
        <p className="admin-notice" role="status">
          יעלה לאתר בעוד כ-2 דקות.{" "}
          <a href={commitUrl(q.commit)!} target="_blank" rel="noopener noreferrer">
            צפייה בקומיט ב-GitHub
          </a>
        </p>
      ) : null}
      {q.saved && q.cover === "failed" ? (
        <p className="admin-notice" role="alert">
          הפריט נשמר, אבל תמונת השער לא הועתקה. הריצו node scripts/images/regenerate.mjs promote {mode} {item?.slug} במחשב המקומי.
        </p>
      ) : null}
      {q.error ? (
        <p className="admin-notice" role="alert">
          {ERRORS[q.error] ?? "השמירה נכשלה. נסו שוב, ואם זה חוזר, בדקו את הקובץ בעורך טקסט."}
        </p>
      ) : null}
      {loadError ? (
        <p className="admin-notice" role="alert">
          קובץ תוכן אינו תקין, ולכן הפריט לא נטען. תקנו את הקובץ בעורך טקסט ורעננו את הדף.
        </p>
      ) : null}
      {q.slug && !item && !loadError ? <p role="alert">{ERRORS.missing}</p> : null}

      {item ? (
        <dl className="admin-item-facts">
          <dt>מקור</dt>
          <dd>
            {item.source ? (
              <bdi dir="ltr">
                {item.source.kind}: {item.source.ref}
                {item.source.note ? ` (${item.source.note})` : ""}
              </bdi>
            ) : (
              "לא צוין"
            )}
          </dd>
          <dt>דוגמה</dt>
          <dd>{item.sample ? "כן: מוצג עם התווית \"דוגמה — יותם כותב את הגרסה האמיתית\"." : "לא"}</dd>
          <dt>תמונה</dt>
          <dd>
            {item.image ? (
              <>
                <bdi dir="ltr">{item.image.src}</bdi> ({item.image.provider})
                {cover ? <img className="admin-cover" src={cover} alt={item.image.alt} width={320} height={180} /> : null}
              </>
            ) : (
              "אין עדיין"
            )}
          </dd>
        </dl>
      ) : null}

      <form method="post" action="/api/admin/items/" className="admin-form" aria-label={title}>
        <input type="hidden" name="csrf" value={csrf} />
        <input type="hidden" name="intent" value={item ? "edit" : "create"} />
        <input type="hidden" name="version" value={version} />
        <input type="hidden" name="mode" value={mode} />
        <p>אגף: {MODE_NAME[mode]}</p>
        <Field id="f-slug" label="מזהה (בכתובת)" hint="אותיות לטיניות קטנות, ספרות ומקפים, למשל al-hazman. אי אפשר לשנות אחרי היצירה.">
          <input id="f-slug" name="slug" required pattern="[a-z0-9][a-z0-9\-]*" dir="ltr" aria-describedby="f-slug-hint" defaultValue={item?.slug ?? ""} readOnly={Boolean(item)} />
        </Field>
        <Field id="f-type" label="סוג">
          <select id="f-type" name="type" defaultValue={item?.type ?? "post"}>
            {TYPES.map((t) => (
              <option key={t} value={t}>
                {TYPE_NAME[t]}
              </option>
            ))}
          </select>
        </Field>
        <Field id="f-title" label="כותרת">
          <input id="f-title" name="title" required dir="auto" defaultValue={item?.title ?? ""} />
        </Field>
        <Field id="f-summary" label="תקציר קצר">
          <input id="f-summary" name="summary" dir="auto" defaultValue={item?.summary ?? ""} />
        </Field>
        <Field id="f-category" label="קטגוריה">
          <input id="f-category" name="category" required dir="auto" defaultValue={item?.category ?? ""} />
        </Field>
        <Field id="f-series" label="סדרה (מזהה)" hint="ריק אם הפריט אינו חלק מסדרה.">
          <input id="f-series" name="seriesSlug" dir="ltr" aria-describedby="f-series-hint" defaultValue={item?.series?.slug ?? ""} />
        </Field>
        <Field id="f-order" label="מספר החלק בסדרה">
          <input id="f-order" name="seriesOrder" inputMode="numeric" pattern="\d*" dir="ltr" defaultValue={item?.series ? String(item.series.order) : ""} />
        </Field>
        <Field id="f-tags" label="תגיות" hint="מופרדות בפסיקים.">
          <input id="f-tags" name="tags" dir="auto" aria-describedby="f-tags-hint" defaultValue={item?.tags.join(", ") ?? ""} />
        </Field>
        <Field id="f-status" label="מצב" hint="רק פריט במצב &quot;פורסם&quot; מופיע באתר.">
          <select id="f-status" name="status" aria-describedby="f-status-hint" defaultValue={item?.status ?? "draft"}>
            <option value="draft">{STATUS_NAME.draft}</option>
            <option value="published">{STATUS_NAME.published}</option>
          </select>
        </Field>
        <Field id="f-date" label="תאריך פרסום">
          <input id="f-date" name="publishedAt" type="date" required dir="ltr" defaultValue={item?.publishedAt ?? today} />
        </Field>
        <div className="admin-field admin-check">
          <input id="f-comments" name="comments" type="checkbox" defaultChecked={item?.comments ?? true} />
          <label htmlFor="f-comments">תגובות פתוחות</label>
        </div>
        <Field id="f-abstract" label="תקציר המאמר" hint="למאמרים בלבד.">
          <textarea id="f-abstract" name="abstract" rows={4} dir="auto" aria-describedby="f-abstract-hint" defaultValue={item?.abstract ?? ""} />
        </Field>
        <Field id="f-body" label="גוף הטקסט (Markdown)">
          <textarea id="f-body" name="body" rows={18} dir="auto" defaultValue={item?.body ?? ""} />
        </Field>
        <p>
          <button type="submit">שמירה</button>
        </p>
      </form>

      {item ? (
        <section aria-labelledby="preview-title" lang="he" dir="rtl" className="admin-preview" data-testid="preview">
          <h2 id="preview-title">תצוגה מקדימה</h2>
          <h3>{item.title}</h3>
          <Html html={preview} />
        </section>
      ) : null}
    </main>
  );
}
