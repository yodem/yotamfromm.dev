import { z } from "zod";

// Shared by the API (server) and SubscribeForm (client): one definition of a valid address.
export const MAX_EMAIL = 200;

export const normaliseEmail = (s: string): string => s.trim().toLowerCase();

const email = z.string().trim().max(MAX_EMAIL).pipe(z.email());

// Explicit field allowlist; strict() rejects unknown keys. "website" is the honeypot and must stay empty.
const subscribeRequest = z
  .object({
    email: z.string().max(1000),
    website: z.string().max(200).optional(),
  })
  .strict();

export type SubscribeParse =
  | { ok: true; email: string }
  | { ok: false; error: "invalid"; field?: "email" }
  | { ok: false; error: "spam" };

export function parseSubscribe(input: unknown): SubscribeParse {
  const r = subscribeRequest.safeParse(input);
  if (!r.success) return { ok: false, error: "invalid" };
  if (r.data.website) return { ok: false, error: "spam" };
  const e = email.safeParse(r.data.email);
  if (!e.success) return { ok: false, error: "invalid", field: "email" };
  return { ok: true, email: normaliseEmail(e.data) };
}

/** On-blur validation for the form. Null when fine; otherwise what is wrong and how to fix it. `locale` is the page's. */
export function emailFieldError(value: string, locale: "he" | "en" = "he"): string | null {
  const v = value.trim();
  if (locale === "en") {
    if (!v) return "No email address was entered. Type your email address, for example name@example.com.";
    if (v.length > MAX_EMAIL) return `The address is too long (up to ${MAX_EMAIL} characters). Check that you typed a single address.`;
    if (!v.includes("@")) return "The address is missing the @ sign. Type a full address, for example name@example.com.";
    if (!email.safeParse(v).success)
      return "That does not look like a valid email address. Check that there is a domain with a dot after the @, for example example.com.";
    return null;
  }
  if (!v) return "לא הוזנה כתובת מייל. הקלידו את כתובת המייל שלכם, למשל name@example.com.";
  if (v.length > MAX_EMAIL) return `הכתובת ארוכה מדי (עד ${MAX_EMAIL} תווים). בדקו שהקלדתם כתובת אחת בלבד.`;
  if (!v.includes("@")) return "בכתובת חסר הסימן @. הקלידו כתובת מלאה, למשל name@example.com.";
  if (!email.safeParse(v).success)
    return "הכתובת לא נראית כמו כתובת מייל תקינה. בדקו שאחרי ה-@ יש שם דומיין עם נקודה, למשל example.com.";
  return null;
}

/** Guidance for an error code from the API (or "network" when the request never arrived): Hebrew, or English for the developer pages. */
export function serverErrorMessage(code: string, locale: "he" | "en" = "he"): string {
  if (locale === "en") {
    switch (code) {
      case "rate_limited":
        return "Too many sign-up requests came from this network. Wait a few minutes and try again.";
      case "unavailable":
        return "Signing up is not available right now. Try again later.";
      case "invalid":
        return "That address was not accepted. Check that it is a full email address and try again.";
      case "network":
        return "We could not reach the server. Check your internet connection and try again.";
      default:
        return "Something went wrong sending that. Refresh the page and try again.";
    }
  }
  switch (code) {
    case "rate_limited":
      return "נשלחו יותר מדי בקשות הרשמה מהרשת הזאת. חכו כמה דקות ונסו שוב.";
    case "unavailable":
      return "ההרשמה לא זמינה כרגע. נסו שוב מאוחר יותר.";
    case "invalid":
      return "הכתובת לא התקבלה. בדקו שהיא כתובת מייל מלאה ונסו שוב.";
    case "network":
      return "לא הצלחנו להגיע לשרת. בדקו את החיבור לאינטרנט ונסו שוב.";
    default:
      return "משהו השתבש בשליחה. רעננו את העמוד ונסו שוב.";
  }
}

export const SUBSCRIBE_SENT_MESSAGE_EN = "Thanks! If this is a new signup, a welcome email is on its way.";
export const SUBSCRIBE_SENT_MESSAGE = "תודה! אם זו הרשמה חדשה, מייל קבלת פנים בדרך אליכם.";
