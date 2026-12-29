"use client";

// SubscribeSlot (docs/interface-v3.md): one newsletter for everything. Unstyled on purpose: semantic HTML and class
// names only; Phase 1 styles it. Works without JavaScript (a native POST that redirects back with #subscribe-<outcome>).
import { useId, useState, type FormEvent } from "react";
import { gaEvent } from "@/lib/analytics/ga-events";
import { newsletterSucceeded } from "@/lib/analytics/outcomes";
import { emailFieldError, serverErrorMessage, SUBSCRIBE_SENT_MESSAGE, SUBSCRIBE_SENT_MESSAGE_EN } from "@/lib/newsletter/validate";

export interface SubscribeFormProps {
  /** Path the no-JavaScript post returns to (same site only). Defaults to "/". */
  returnTo?: string;
  heading?: string;
  /** The page's language: Hebrew (default) or English (the developer section). */
  locale?: "he" | "en";
}

const COPY = {
  he: {
    heading: "עדכון שבועי במייל",
    email: "כתובת מייל",
    hint: "פעם בשבוע, רק כשיש תוכן חדש. אחרי ההרשמה יישלח מייל קבלת פנים, ובכל מייל יש קישור להסרה.",
    site: "אתר",
    sending: "שולח…",
    submit: "הרשמה",
  },
  en: {
    heading: "A weekly update by email",
    email: "Email address",
    hint: "Once a week, only when there is something new. After you sign up we send a welcome email, and every email has an unsubscribe link.",
    site: "Website",
    sending: "Sending…",
    submit: "Sign up",
  },
} as const;

type State = { kind: "idle" } | { kind: "sending" } | { kind: "sent" } | { kind: "error"; message: string };

export function SubscribeForm({ returnTo = "/", locale = "he", heading }: SubscribeFormProps) {
  const C = COPY[locale];
  const uid = useId();
  const ids = { email: `${uid}-email`, hint: `${uid}-hint`, error: `${uid}-error`, status: `${uid}-status`, heading: `${uid}-heading` };
  const [value, setValue] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [state, setState] = useState<State>({ kind: "idle" });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const err = emailFieldError(value, locale);
    setFieldError(err);
    if (err) {
      document.getElementById(ids.email)?.focus();
      return;
    }
    const website = (new FormData(e.currentTarget).get("website") as string | null) ?? "";
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/newsletter/subscribe/", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: value.trim(), website }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; configured?: boolean };
      if (res.ok) {
        if (newsletterSucceeded(res.status, body)) gaEvent("newsletter_request", { method: "newsletter" });
        setState({ kind: "sent" });
        return;
      }
      const code = res.status === 429 ? "rate_limited" : res.status === 503 ? "unavailable" : (body.error ?? "unknown");
      if (code === "invalid") setFieldError(emailFieldError(value, locale) ?? serverErrorMessage("invalid", locale));
      setState({ kind: "error", message: serverErrorMessage(code, locale) });
    } catch {
      setState({ kind: "error", message: serverErrorMessage("network", locale) });
    }
  }

  const describedBy = [ids.hint, fieldError ? ids.error : null].filter(Boolean).join(" ");

  return (
    <section className="subscribe" aria-labelledby={ids.heading}>
      <h2 id={ids.heading} className="subscribe-heading">
        {heading ?? C.heading}
      </h2>
      <form className="subscribe-form" method="post" action="/api/newsletter/subscribe/" noValidate onSubmit={onSubmit}>
        <input type="hidden" name="return" value={returnTo} />
        <p id={ids.hint} className="subscribe-hint">
          {C.hint}
        </p>
        <div className="subscribe-row">
          <div className="subscribe-field">
            <label htmlFor={ids.email} className="subscribe-label">
              {C.email}
            </label>
            <input
              id={ids.email}
              className="subscribe-input"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              dir="ltr"
              required
              maxLength={200}
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (fieldError) setFieldError(emailFieldError(e.target.value, locale));
              }}
              onBlur={() => setFieldError(emailFieldError(value, locale))}
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={describedBy}
            />
          </div>
          <button type="submit" className="subscribe-submit btn btn-primary" disabled={state.kind === "sending"} aria-disabled={state.kind === "sending" || undefined}>
            {state.kind === "sending" ? C.sending : C.submit}
          </button>
        </div>
        {fieldError ? (
          <p id={ids.error} className="subscribe-error" role="alert">
            {fieldError}
          </p>
        ) : null}
        {/* Honeypot: hidden from people and assistive tech; bots that fill it are dropped. */}
        <div className="subscribe-hp" hidden aria-hidden="true">
          <label htmlFor={`${uid}-website`}>{C.site}</label>
          <input id={`${uid}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
        </div>
        <p id={ids.status} className="subscribe-status" role="status" aria-live="polite">
          {state.kind === "sent" ? (locale === "en" ? SUBSCRIBE_SENT_MESSAGE_EN : SUBSCRIBE_SENT_MESSAGE) : state.kind === "error" ? state.message : ""}
        </p>
      </form>
    </section>
  );
}

export default SubscribeForm;
