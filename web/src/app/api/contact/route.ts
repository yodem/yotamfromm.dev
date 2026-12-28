import { appSecret } from "@/lib/config";
import { getMailer } from "@/lib/email";
import { CONTACT_TOPICS, parseContact } from "@/lib/contact";
import { sameOrigin } from "@/lib/csrf";
import { clientIp, json, notConfigured } from "@/lib/http";
import { mailSubject, renderMail } from "@/lib/mail/layout";
import { sendMail } from "@/lib/notify";
import { heT } from "@/i18n/he";
import { checkRateLimit, hashIp } from "@/lib/comments/ratelimit";

export const dynamic = "force-dynamic";

// Per-instance memory is enough for a contact form: the host's limits and the honeypot do the rest.
const g = globalThis as unknown as { __contactHits?: Map<string, number[]> };
const hits = (g.__contactHits ??= new Map<string, number[]>());

type Outcome = "sent" | "unavailable" | "invalid" | "rate-limited" | "failed";

const isFormPost = (req: Request) => {
  const type = req.headers.get("content-type") ?? "";
  return type.includes("application/x-www-form-urlencoded") || type.includes("multipart/form-data");
};

/**
 * A native form post (no JavaScript) is answered with a 303 back to the v3 contact page: /contact/?sent=1 on success,
 * /contact/?error=<outcome> otherwise, each with #contact-<outcome> so the static page shows the matching notice
 * through :target. A fixed, same-site path: nothing in the request can change where it points.
 */
function contactRedirect(outcome: Outcome): string {
  return outcome === "sent" ? "/contact/?sent=1#contact-sent" : `/contact/?error=${outcome}#contact-${outcome}`;
}

function backToPage(outcome: Outcome): Response {
  return new Response(null, { status: 303, headers: { location: contactRedirect(outcome), "cache-control": "no-store" } });
}

export async function POST(req: Request) {
  const asForm = isFormPost(req);
  let form: FormData | undefined;
  if (asForm) {
    try {
      form = await req.formData();
    } catch {
      form = undefined;
    }
  }
  const reply = (outcome: Outcome, api: () => Response) => (asForm ? backToPage(outcome) : api());

  // Resend, or the in-memory stub on local/test runs; none on a deployment without a key.
  if (!getMailer()) return reply("unavailable", notConfigured); // the page then shows the obfuscated email instead
  if (!sameOrigin(req.headers.get("origin"), req.headers.get("host"))) return json({ error: "csrf" }, 403);
  let raw: unknown;
  if (asForm) {
    if (!form) return backToPage("invalid");
    // Same field allowlist as the JSON body: unknown keys (other than the page's own `locale`) are rejected by parseContact.
    raw = Object.fromEntries([...form.entries()].filter(([k]) => k !== "locale").map(([k, v]) => [k, typeof v === "string" ? v : ""]));
  } else {
    try {
      raw = await req.json();
    } catch {
      return json({ error: "invalid" }, 400);
    }
  }
  const parsed = parseContact(raw);
  if (!parsed.ok) return reply("invalid", () => json({ error: parsed.error }, 400));

  const key = hashIp(clientIp(req), appSecret() ?? "contact");
  const now = Date.now();
  const limit = checkRateLimit(hits.get(key) ?? [], now);
  if (!limit.ok) {
    return reply("rate-limited", () =>
      json({ error: "rate_limited", retryAfterSeconds: limit.retryAfterSeconds }, 429, {
        "retry-after": String(limit.retryAfterSeconds),
      }),
    );
  }
  hits.set(key, [...(hits.get(key) ?? []).filter((t) => now - t < 600_000), now]);

  const { name, email, message, organisation, topic, mode } = parsed.value;
  const topicLabel = CONTACT_TOPICS.find((t) => t.id === topic)?.label;
  const t = heT("notify.contact");
  const facts = [
    `${t("from")}: ${name} <${email}>`,
    ...(organisation ? [`${t("organisation")}: ${organisation}`] : []),
    ...(topicLabel ? [`${t("topic")}: ${topicLabel}`] : []),
    ...(mode ? [`${t("side")}: ${mode}`] : []),
  ];
  const { html, text } = renderMail({
    heading: t("heading"),
    lead: t("lead", { name }),
    blocks: [...facts.map((f) => ({ type: "p" as const, text: f })), { type: "quote", text: message }],
  });
  const sent = await sendMail({ subject: mailSubject(t("event"), name), replyTo: email, text, html });
  if (sent) return reply("sent", () => json({ sent: true }));
  return reply("failed", () => json({ error: "send_failed" }, 502));
}
