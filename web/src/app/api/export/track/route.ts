// POST /api/export/track/ { path, action: "agents" } (r6 G28): the panel's one click that has no request of its
// own (copying the agent line). Downloads and "copy Markdown" are counted by their GET routes. Same rules as the
// view counter: Origin required and equal to this host, JSON only, a known public page only, no raw IP stored.
import { sameOrigin } from "@/lib/csrf";
import { json, notConfigured } from "@/lib/http";
import { cleanPagePath } from "@/lib/agents/exporter";
import { resolvePage } from "@/lib/agents/markdown";
import { recordHit } from "@/lib/agents/track";
import { viewsEnabled } from "@/lib/views/config";

export const dynamic = "force-dynamic";

const ACTIONS = { agents: "export-agents" } as const;

export async function POST(req: Request) {
  if (!viewsEnabled()) return notConfigured();
  const origin = req.headers.get("origin");
  if (!origin || !sameOrigin(origin, req.headers.get("host"))) return json({ error: "csrf" }, 403);
  if (!(req.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) return json({ error: "unsupported" }, 415);
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const body = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const keys = Object.keys(body);
  const action = typeof body.action === "string" && Object.hasOwn(ACTIONS, body.action) ? (body.action as keyof typeof ACTIONS) : null;
  const pagePath = typeof body.path === "string" ? cleanPagePath(body.path) : null;
  if (!action || !pagePath || keys.some((k) => k !== "action" && k !== "path")) return json({ error: "invalid" }, 400);
  let known: boolean;
  try {
    known = resolvePage(pagePath) != null;
  } catch {
    return json({ error: "unavailable" }, 503);
  }
  if (!known) return json({ error: "not_found" }, 404);
  const counted = await recordHit(req, ACTIONS[action], pagePath);
  return json({ counted });
}
