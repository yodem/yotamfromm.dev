// View counts (spec P6).
//   GET  /api/views/?items=<mode>/<slug>,<mode>/<slug>   → { counts: { "<mode>/<slug>": n } }   (one query, ≤ 50 items)
//   POST /api/views/ { mode, slug }                       → { counted, views }
// One count per visitor per item per UTC day (daily-salted HMAC of IP + user agent; the raw IP is never stored).
// Bots and rate-limited IPs get the same answer as a reader whose view was already counted: nothing to learn.
import { appSecret, isStubEnabled } from "@/lib/config";
import { sameOrigin } from "@/lib/csrf";
import { clientIp, json, notConfigured, unavailable } from "@/lib/http";
import { getItem } from "@/lib/items";
import { VIEW_RATE_LIMIT, viewsEnabled } from "@/lib/views/config";
import { getViewStore } from "@/lib/views/store";
import { keyOf, parseItemKeys, parseViewPost } from "@/lib/views/validate";
import { dayKey, ipKey, isBotUserAgent, visitorKey } from "@/lib/views/visitor";

export const dynamic = "force-dynamic";

/** A store or database failure is a retryable 503 with a one-line log (error name only: no query, no secret). */
function storeDown(where: string, err: unknown): Response {
  console.error(`views ${where}: store unavailable (${err instanceof Error ? err.name : "unknown"})`);
  return unavailable();
}

export async function GET(req: Request) {
  if (!viewsEnabled()) return notConfigured();
  const keys = parseItemKeys(new URL(req.url).searchParams.get("items"));
  if (keys.length === 0) return json({ error: "invalid" }, 400);
  try {
    const store = await getViewStore();
    if (!store) return notConfigured();
    const found = await store.counts(keys);
    return json({ counts: Object.fromEntries(keys.map((k) => [keyOf(k), found.get(keyOf(k)) ?? 0])) });
  } catch (err) {
    return storeDown("GET", err);
  }
}

export async function POST(req: Request) {
  if (!viewsEnabled()) return notConfigured();
  const secret = appSecret();
  if (!secret) return notConfigured();

  // 1. origin: a browser always sends Origin on a POST, so here it is required (unlike GET-like tools) and must match.
  const origin = req.headers.get("origin");
  if (!origin || !sameOrigin(origin, req.headers.get("host"))) return json({ error: "csrf" }, 403);
  // 2. JSON only: a cross-site form cannot send it without a CORS preflight.
  if (!(req.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) return json({ error: "unsupported" }, 415);
  // 3. explicit allowlist
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const parsed = parseViewPost(raw);
  if (!parsed.ok) return json({ error: "invalid" }, 400);
  const { mode, slug } = parsed.value;

  try {
    // Published items only (every item on the local stub, where they are all drafts). A malformed content file makes
    // getItem throw: that is a 503, not a 500.
    if (!getItem(mode, slug, { includeDrafts: isStubEnabled() })) return json({ error: "not_found" }, 404);
    const store = await getViewStore();
    if (!store) return notConfigured();
    const ua = req.headers.get("user-agent") ?? "";
    if (isBotUserAgent(ua)) {
      const counts = await store.counts([{ mode, slug }]);
      return json({ counted: false, views: counts.get(keyOf({ mode, slug })) ?? 0 });
    }
    const ip = clientIp(req);
    const day = dayKey();
    const result = await store.record(
      { mode, slug, day, visitor: visitorKey(ip, ua, secret, day), ip: ipKey(ip, secret, day) },
      VIEW_RATE_LIMIT,
    );
    return json(result);
  } catch (err) {
    return storeDown("POST", err);
  }
}
