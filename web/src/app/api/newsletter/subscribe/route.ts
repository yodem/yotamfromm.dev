import { sameOrigin } from "@/lib/csrf";
import { getMailer } from "@/lib/email";
import { clientIp, json, notConfigured, unavailable } from "@/lib/http";
import { siteUrl } from "@/lib/site";
import { checkRateLimit, hashIp } from "@/lib/comments/ratelimit";
import { newsletterSecret, SUBSCRIBE_WINDOW_MS } from "@/lib/newsletter/config";
import { subscribe } from "@/lib/newsletter/service";
import { getNewsletterStore } from "@/lib/newsletter/store";
import { parseSubscribe } from "@/lib/newsletter/validate";

export const dynamic = "force-dynamic";

// Per-instance memory per IP hash, like the contact form; the per-address cap in the database is the real guard.
const g = globalThis as unknown as { __subscribeHits?: Map<string, number[]> };
const hits = () => (g.__subscribeHits ??= new Map<string, number[]>());

type Outcome = "sent" | "invalid" | "rate-limited" | "unavailable";

const isFormPost = (req: Request) => {
  const type = req.headers.get("content-type") ?? "";
  return type.includes("application/x-www-form-urlencoded") || type.includes("multipart/form-data");
};

/** Only a same-site absolute path ("/x", never "//host" or "/\\host") can be a redirect target. */
const safeReturn = (v: unknown): string => (typeof v === "string" && /^\/(?![/\\])[^\s#]*$/.test(v) ? v : "/");

export async function POST(req: Request) {
  const asForm = isFormPost(req);
  let returnTo = "/";
  let raw: unknown;
  if (asForm) {
    let form: FormData | undefined;
    try {
      form = await req.formData();
    } catch {
      form = undefined;
    }
    returnTo = safeReturn(form?.get("return"));
    // Same allowlist as JSON: only `return` is dropped before parsing; any other unknown key is rejected.
    raw = form ? Object.fromEntries([...form.entries()].filter(([k]) => k !== "return").map(([k, v]) => [k, typeof v === "string" ? v : ""])) : null;
  }
  const reply = (outcome: Outcome, api: () => Response) =>
    asForm
      ? new Response(null, { status: 303, headers: { location: `${returnTo}#subscribe-${outcome}`, "cache-control": "no-store" } })
      : api();

  const secret = newsletterSecret();
  const mailer = getMailer();
  let store;
  try {
    store = await getNewsletterStore();
  } catch {
    return reply("unavailable", unavailable);
  }
  if (!store || !mailer || !secret) return reply("unavailable", notConfigured);

  // Anonymous form: same-origin check, honeypot and rate limits stand in for the per-user CSRF token.
  if (!sameOrigin(req.headers.get("origin"), req.headers.get("host"))) return json({ error: "csrf" }, 403);
  if (!asForm) {
    try {
      raw = await req.json();
    } catch {
      return json({ error: "invalid" }, 400);
    }
  }
  const parsed = parseSubscribe(raw);
  if (!parsed.ok) {
    const body = parsed.error === "invalid" && "field" in parsed && parsed.field ? { error: "invalid", field: parsed.field } : { error: parsed.error };
    return reply("invalid", () => json(body, 400));
  }

  const key = hashIp(clientIp(req), secret);
  const now = Date.now();
  const seen = (hits().get(key) ?? []).filter((t) => now - t < SUBSCRIBE_WINDOW_MS);
  const limit = checkRateLimit(seen, now);
  if (!limit.ok) {
    return reply("rate-limited", () =>
      json({ error: "rate_limited", retryAfterSeconds: limit.retryAfterSeconds }, 429, { "retry-after": String(limit.retryAfterSeconds) }),
    );
  }
  hits().set(key, [...seen, now]);

  try {
    await subscribe({ store, mailer, baseUrl: siteUrl(), secret, now: new Date(now) }, parsed.email);
  } catch (err) {
    console.error(`newsletter subscribe: store unavailable (${err instanceof Error ? err.name : "unknown"})`);
    return reply("unavailable", unavailable);
  }
  // The same answer for new, pending, unsubscribed and already-active addresses, and when the mail provider refused:
  // nothing here tells a caller whether an address is on the list.
  return reply("sent", () => json({ ok: true }, 202));
}
