import Html from "@/components/Html";
import { configuredGaId } from "@/components/engagement/AnalyticsCore";
import { ConsentSettings } from "@/components/engagement/ConsentSettings";
import ReadHead from "@/components/philosopher/ReadHead";
import { getPage } from "@/lib/content";
import { renderMarkdown } from "@/lib/markdown";
import { pageMetadata } from "@/lib/metadata";

export function generateMetadata() {
  const page = getPage("privacy");
  return pageMetadata("/privacy/", page.title, page.summary);
}

// Read page in the home scene (styles/reading.css). The view-count and analytics sections are written here, next to
// the code that does what they describe (lib/views, components/engagement/Analytics*), so the two cannot drift.
export default async function Privacy() {
  const page = getPage("privacy");
  const gaOn = configuredGaId() != null;
  return (
    <div className="read-page">
      <ReadHead title={page.title} lead={page.summary} />
      <Html html={await renderMarkdown(page.body, "he")} className="prose read-body" />
      <div className="prose read-body" data-privacy="terms">
        <h2 id="terms">זכויות יוצרים ותנאי שימוש</h2>
        <p>
          התכנים באתר הזה (פוסטים, מאמרים, תיאורי פרויקטים, תמונות ואיורים) הם © יותם פרום, אלא אם נכתב אחרת. אפשר, ומוזמנים,
          לצטט קטעים קצרים בציון שם הכותב וקישור לעמוד המקור. אפשר לשתף קישורים לכל עמוד.
        </p>
        <p>
          AI agents ו-crawlers רשאים לקרוא את האתר ולצטט ממנו עם קישור למקור: כל עמוד זמין גם בגרסת Markdown,
          ויש קובץ <code>llms.txt</code>. העתקה מלאה או המונית של התכנים ופרסומם מחדש, בשמכם או בלי ציון המקור, אינם
          מותרים בלי הסכמה מראש.
        </p>
        <p>
          זו הצהרה על זכויות, לא חסימה: האתר לא מונע העתקה ולא מסתיר טקסט מקוראים או מ-agents. לבקשת רשות לשימוש מעבר
          לאמור אפשר לכתוב דרך עמוד צור הקשר.
        </p>
      </div>
      <div className="prose read-body" data-privacy="engagement">
        <h2 id="views">ספירת צפיות</h2>
        <p>
          ליד פוסטים, מאמרים ופרויקטים מוצג מספר הצפיות בהם. כדי לספור כל קורא פעם אחת ביום, השרת מחשב מכתובת ה־IP
          ומזהה הדפדפן (User-Agent) קוד מגובב (HMAC) עם מלח שמתחלף כל יום. הכתובת עצמה לא נשמרת. הקוד המגובב נמחק אחרי
          יומיים, ומה שנשאר הוא רק מספר הצפיות בכל פריט, בסך הכול ולפי יום. רובוטים וסורקים לא נספרים. הספירה לא משתמשת בעוגיות או באחסון
          הדפדפן.
        </p>
        <p>
          בנוסף, Vercel, שמארחת את האתר, סופרת צפיות בדפים ומודדת את מהירות הטעינה שלהם, בלי עוגיות ובלי לשמור מזהה קבוע של
          מבקרים.
        </p>
        <h2 id="search">חיפוש</h2>
        <p>
          החיפוש באתר רץ בדפדפן שלכם, והמילים שאתם מקלידים לא נשלחות לשום מקום ולא נשמרות אצלי. הן מופיעות רק בכתובת
          הדף, אחרי הסימן <code>#</code>, ולכן גם בהיסטוריה של הדפדפן שלכם.
        </p>
        <h2 id="analytics">
          <bdi lang="en" dir="ltr">
            Google Analytics
          </bdi>
        </h2>
        {gaOn ? (
          <>
            <p>
              האתר מודד ביקורים עם Google Analytics 4 רק אם אישרתם זאת בהודעה שבתחתית הדף. בלי אישור לא נטען שום רכיב
              מדידה מ־Google. גם עם אישור, ההסכמה היא לסטטיסטיקה בלבד: אחסון לצורכי פרסום, התאמה אישית של פרסומות ו־Google
              signals כבויים.
            </p>
            <p>
              הבחירה נשמרת באחסון המקומי של הדפדפן (<code>localStorage</code>, תחת המפתח <code>analytics-consent</code>)
              עם התאריך שבו בחרתם, ונשאלת שוב אחרי שנה. אם אישרתם, Google שומרת עוגיות <code>_ga</code> ומעבדת את נתוני
              הביקור לפי מדיניות הפרטיות שלה. אפשר לחזור בכם בכל רגע: ביטול ההסכמה מפסיק את המדידה ומוחק את עוגיות{" "}
              <code>_ga</code> של האתר.
            </p>
            <p>
              <ConsentSettings enabled={gaOn} />
            </p>
          </>
        ) : (
          <p>
            כרגע Google Analytics לא מופעל באתר, ושום רכיב מדידה לא נטען מ־Google. אם יופעל, הוא ייטען רק אחרי אישור מפורש
            בהודעה בתחתית הדף, עם אפשרות לסרב באותה קלות, והדף הזה יאפשר לשנות את הבחירה בכל רגע.
          </p>
        )}
      </div>
    </div>
  );
}
