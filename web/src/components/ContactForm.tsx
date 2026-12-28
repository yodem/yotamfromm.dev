"use client";

import { useEffect, useState } from "react";
import { gaEvent } from "@/lib/analytics/ga-events";
import { contactSucceeded } from "@/lib/analytics/outcomes";
import EmailLink from "./EmailLink";

export interface ContactLabels {
  name: string;
  email: string;
  message: string;
  organisation: string;
  optional: string;
  submit: string;
  sending: string;
  sent: string;
  notOn: string;
  emailPlaceholder: string;
  topicLegend: string;
  modeLegend: string;
  modeHint: string;
  errors: { invalid: string; rate_limited: string; generic: string };
}

export interface ContactOption {
  id: string;
  label: string;
}

type Status = "idle" | "sending" | "sent" | "off" | "error";

export default function ContactForm({
  labels,
  emailParts,
  locale,
  topics,
  modes,
  defaultMode,
}: {
  labels: ContactLabels;
  emailParts: string[];
  locale: string;
  topics: ContactOption[];
  modes: ContactOption[];
  defaultMode: string;
}) {
  const [topic, setTopic] = useState<string>("");
  const [mode, setMode] = useState<string>(defaultMode);
  // The page is static, so the side is preselected from ?mode= after hydration (an unknown value is ignored).
  useEffect(() => {
    const m = new URLSearchParams(window.location.search).get("mode");
    if (m && modes.some((o) => o.id === m)) setMode(m);
  }, [modes]);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;
    const f = new FormData(e.currentTarget);
    setStatus("sending");
    setError(null);
    try {
      const res = await fetch("/api/contact/", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: String(f.get("name") ?? ""),
          email: String(f.get("email") ?? ""),
          message: String(f.get("message") ?? ""),
          organisation: String(f.get("organisation") ?? ""),
          website: String(f.get("website") ?? ""),
          ...(topic ? { topic } : {}),
          ...(mode ? { mode } : {}),
        }),
      });
      if (res.status === 503) return setStatus("off");
      if (contactSucceeded(res.status)) {
        gaEvent("generate_lead", { form: "contact" });
        return setStatus("sent");
      }
      const data = await res.json().catch(() => ({}));
      setError(data.error === "invalid" ? labels.errors.invalid : data.error === "rate_limited" ? labels.errors.rate_limited : labels.errors.generic);
      setStatus("error");
    } catch {
      setError(labels.errors.generic);
      setStatus("error");
    }
  }

  if (status === "sent") return <p role="status" className="notice">{labels.sent}</p>;
  if (status === "off") {
    return (
      <p role="status" className="notice">
        {labels.notOn} <EmailLink parts={emailParts} placeholder={labels.emailPlaceholder} />
      </p>
    );
  }
  return (
    <>
      {/* Native-post fallback: /api/contact/ answers a form post with a 303 back to this page's #contact-<outcome>.
          The page stays static; each notice is hidden until :target shows it, so it needs no script and no query string. */}
      <p id="contact-sent" role="status" className="notice contact-status">{labels.sent}</p>
      <p id="contact-unavailable" role="status" className="notice contact-status">
        {labels.notOn} <EmailLink parts={emailParts} placeholder={labels.emailPlaceholder} />
      </p>
      <p id="contact-invalid" role="alert" className="notice contact-status">{labels.errors.invalid}</p>
      <p id="contact-rate-limited" role="alert" className="notice contact-status">{labels.errors.rate_limited}</p>
      <p id="contact-failed" role="alert" className="notice contact-status">{labels.errors.generic}</p>
      <form onSubmit={onSubmit} method="post" action="/api/contact/" className="contact-form" noValidate={false}>
        <input type="hidden" name="locale" value={locale} />
        <fieldset className="contact-choice" data-choice="topic">
          <legend>{labels.topicLegend}</legend>
          <div className="contact-options">
            {topics.map((o) => (
              <label key={o.id} className="contact-option">
                <input type="radio" name="topic" value={o.id} checked={topic === o.id} onChange={() => setTopic(o.id)} />
                <span>{o.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="contact-choice" data-choice="mode">
          <legend>{labels.modeLegend}</legend>
          <p className="muted contact-choice-hint">{labels.modeHint}</p>
          <div className="contact-options">
            {modes.map((o) => (
              <label key={o.id} className="contact-option" data-mode={o.id}>
                <input type="radio" name="mode" value={o.id} checked={mode === o.id} onChange={() => setMode(o.id)} />
                <span>{o.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="field">
          <label htmlFor="contact-name">{labels.name}</label>
          <input id="contact-name" name="name" required maxLength={100} autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="contact-email">{labels.email}</label>
          <input id="contact-email" name="email" type="email" required maxLength={200} autoComplete="email" dir="ltr" />
        </div>
        <div className="field">
          <label htmlFor="contact-message">{labels.message}</label>
          <textarea id="contact-message" name="message" required minLength={5} maxLength={4000} rows={6} dir="auto" />
        </div>
        <div className="field">
          <label htmlFor="contact-org">
            {labels.organisation} <span className="muted">({labels.optional})</span>
          </label>
          <input id="contact-org" name="organisation" maxLength={150} autoComplete="organization" />
        </div>
        <div aria-hidden="true" className="hp">
          <label htmlFor="contact-website">Website</label>
          <input id="contact-website" name="website" tabIndex={-1} autoComplete="off" />
        </div>
        {error ? (
          <p role="alert" className="form-error">
            {error}
          </p>
        ) : null}
        <button type="submit" className="btn btn-primary" disabled={status === "sending"}>
          {status === "sending" ? labels.sending : labels.submit}
        </button>
      </form>
    </>
  );
}
