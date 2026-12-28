// Hebrew copy for comment errors. Each message says what is wrong and then how to fix it.
import { MAX_COMMENT_CHARS, MAX_LINKS } from "./validate";

export const MAX_NAME_CHARS = 60;

const MESSAGES: Record<string, string> = {
  empty: "התגובה ריקה. כתבו משהו לפני השליחה.",
  too_long: `התגובה ארוכה מ-${MAX_COMMENT_CHARS} תווים. קצרו אותה ונסו שוב.`,
  too_many_links: `אפשר לצרף עד ${MAX_LINKS} קישורים בתגובה. הסירו קישור אחד או יותר ונסו שוב.`,
  name_required: "חסר שם לתצוגה. כתבו שם או כינוי ונסו שוב.",
  name_too_long: `השם ארוך מ-${MAX_NAME_CHARS} תווים. קצרו אותו ונסו שוב.`,
  invalid_email: "כתובת המייל לא תקינה. תקנו אותה או השאירו את השדה ריק.",
  rate_limited: "נשלחו יותר מדי תגובות בזמן קצר. חכו כמה דקות ונסו שוב.",
  unauthenticated: "התגובות פתוחות כרגע רק למחוברים. התחברו עם Google או GitHub ונסו שוב.",
  csrf: "הבקשה נחסמה מטעמי אבטחה. רעננו את הדף ונסו שוב.",
  blocked: "לא ניתן לפרסם תגובות מהחשבון הזה. אפשר לפנות דרך דף יצירת הקשר.",
  not_found: "אי אפשר להגיב על הדף הזה. חזרו לפוסט ונסו משם.",
  target_removed: "אי אפשר להגיב על תגובה שהוסרה. אפשר לכתוב תגובה חדשה בסוף הדף.",
  unavailable: "התגובות לא זמינות כרגע. נסו שוב בעוד כמה דקות.",
  unsupported: "הבקשה נשלחה בפורמט לא נתמך. רעננו את הדף ונסו שוב.",
  invalid: "חלק מהשדות לא תקינים. בדקו את הטופס ונסו שוב.",
  network: "אין חיבור לשרת. בדקו את החיבור לאינטרנט ונסו שוב.",
};

export function commentErrorMessage(code: string): string {
  return MESSAGES[code] ?? "משהו השתבש בשליחה. נסו שוב בעוד רגע.";
}
