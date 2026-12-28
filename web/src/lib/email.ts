import { isStubEnabled } from "./config";

// The contact address is never written out in one piece on the server. A client component joins
// these parts after mount. Joined with "@" between the first part and the rest, "." between the rest.
export function emailParts(): string[] {
  return ["yotamfromm123", "gmail", "com"];
}

/** Used by the client component only (after mount). */
export function joinEmail(parts: string[]): string {
  const [user, domain, tld] = parts;
  return `${user}@${domain}.${tld}`;
}

/** The text shown inside <noscript>. */
export function noscriptEmail(parts: string[]): string {
  const [user, domain, tld] = parts;
  return `${user} [at] ${domain} [dot] ${tld}`;
}

// ---------------------------------------------------------------------------------------------------------------
// Mail provider seam. Resend when RESEND_API_KEY is set; an in-memory stub on local/test runs (E2E_STUB=1, never on
// Vercel); otherwise none, and callers answer "not configured". Server-only in practice: nothing below runs in the
// client components that import the helpers above.

/** A stalled Resend call must not hold a request open: give up (and report false) after this long. */
export const MAIL_TIMEOUT_MS = 5_000;

export interface MailMessage {
  to: string[];
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  /** Extra headers, e.g. List-Unsubscribe. */
  headers?: Record<string, string>;
  /** Resend dedupes retries with the same key for 24 h. */
  idempotencyKey?: string;
}

export type SentMail = MailMessage & { at: string };

/**
 * What a send attempt is known to have done: "sent" (accepted), "rejected" (definitely not sent: held in test mode or
 * refused with a 4xx), or "unknown" (timeout, network error, 5xx: it may have gone out).
 */
export type SendOutcome = "sent" | "rejected" | "unknown";

export interface Mailer {
  readonly kind: "resend" | "stub";
  /** True when the provider accepted the message. Never throws, never logs the key, an address or the body. */
  send(m: MailMessage): Promise<boolean>;
  /** The same send with its outcome (optional; a mailer without it is treated as "unknown" on false). */
  sendWithOutcome?(m: MailMessage): Promise<SendOutcome>;
}

/**
 * The From header. Set MAIL_FROM to an address on a domain verified in Resend (docs/setup/resend.md), e.g.
 * `יותם פרום <news@your-domain>`. The fallback is Resend's shared test sender, which only delivers to the
 * Resend account's own address.
 */
export const mailFrom = (): string => process.env.MAIL_FROM || "Yotam site <onboarding@resend.dev>";

/**
 * Test mode (the default, fail-closed): until NEWSLETTER_LIVE=1, real (Resend) mail goes only to the owner.
 * Read on every call, never at module scope.
 */
export const isMailLive = (): boolean => process.env.NEWSLETTER_LIVE === "1";

/** The owner's address: OWNER_EMAIL, else the site's contact address. */
export const ownerEmail = (): string => (process.env.OWNER_EMAIL || joinEmail(emailParts())).trim();

/** True when every recipient may receive real mail now: always in live mode, only the owner in test mode. */
export function recipientsAllowed(to: string[]): boolean {
  if (isMailLive()) return true;
  const owner = ownerEmail().toLowerCase();
  return to.length > 0 && to.every((a) => a.trim().toLowerCase() === owner);
}

const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").slice(0, 200);

/** One Resend API call, bounded by MAIL_TIMEOUT_MS. Resolves to the response, or null on timeout or network error. */
export async function resendRequest(
  apiKey: string,
  path: string,
  init: { method?: string; body?: unknown; idempotencyKey?: string } = {},
): Promise<Response | null> {
  // A broadcast goes to a whole Resend segment, which the allowlist cannot check: refused outside live mode.
  if (path.startsWith("/broadcasts") && !isMailLive()) {
    console.info("[mail] broadcast held: NEWSLETTER_LIVE is not 1");
    return null;
  }
  const ctrl = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Abort the request AND race a timer, so the bound holds even if the fetch implementation ignores the signal.
  const timedOut = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      ctrl.abort();
      resolve(null);
    }, MAIL_TIMEOUT_MS);
  });
  try {
    const headers: Record<string, string> = { authorization: `Bearer ${apiKey}`, "content-type": "application/json" };
    if (init.idempotencyKey) headers["Idempotency-Key"] = init.idempotencyKey.slice(0, 256);
    const req = fetch(`https://api.resend.com${path}`, {
      method: init.method ?? "POST",
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: ctrl.signal,
    });
    req.catch(() => {}); // a late rejection after the timeout must not surface as unhandled
    return await Promise.race([req, timedOut]);
  } catch {
    return null; // network error or abort: nothing from the request or the key is logged
  } finally {
    clearTimeout(timer);
  }
}

export function createResendMailer(apiKey: string): Mailer {
  const mailer: Mailer = {
    kind: "resend",
    async send(m) {
      return (await mailer.sendWithOutcome!(m)) === "sent";
    },
    async sendWithOutcome(m) {
      // Test mode: refuse the whole message (never a filtered subset, never a fake success) unless it goes only to
      // the owner. The log line carries no address.
      if (!recipientsAllowed(m.to)) {
        console.info(`[mail] held in test mode: ${m.to.length} recipient(s) outside the owner allowlist`);
        return "rejected";
      }
      const res = await resendRequest(apiKey, "/emails", {
        idempotencyKey: m.idempotencyKey,
        body: {
          from: mailFrom(),
          to: m.to,
          subject: oneLine(m.subject),
          text: m.text.slice(0, 10_000),
          ...(m.html ? { html: m.html } : {}),
          ...(m.replyTo ? { reply_to: m.replyTo } : {}),
          ...(m.headers ? { headers: m.headers } : {}),
        },
      });
      if (!res) return "unknown"; // timeout or network error: it may have been accepted
      if (res.ok) return "sent";
      return res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429 ? "rejected" : "unknown";
    },
  };
  return mailer;
}

/** Records messages in the given array and logs one line without any address or body. */
export function createStubMailer(outbox: SentMail[]): Mailer {
  return {
    kind: "stub",
    async send(m) {
      outbox.push({ ...m, subject: oneLine(m.subject), at: new Date().toISOString() });
      console.info(`[mail stub] "${oneLine(m.subject)}" to ${m.to.length} recipient(s)`);
      return true;
    },
  };
}

const g = globalThis as unknown as { __mailOutbox?: SentMail[] };

/** What the stub mailer has "sent" in this process (tests and local runs). */
export function stubOutbox(): SentMail[] {
  return (g.__mailOutbox ??= []);
}

/** The mailer for this deployment, or null when mail is not configured (never a stub on Vercel). */
export function getMailer(): Mailer | null {
  const key = process.env.RESEND_API_KEY;
  if (key) return createResendMailer(key);
  if (isStubEnabled()) return createStubMailer(stubOutbox());
  return null;
}
