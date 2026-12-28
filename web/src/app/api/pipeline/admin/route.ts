import { otherMethod, requireAdminApi } from "@/lib/admin-guard";
import { appSecret } from "@/lib/config";
import { sameOrigin, verifyCsrfToken } from "@/lib/csrf";
import { json, notConfigured, unavailable } from "@/lib/http";
import { approvedOutline, isPipelineMode, isStage, LIMITS } from "@/lib/pipeline-runs/stages";
import { getRunStore } from "@/lib/pipeline-runs/store";
import { sendRunNow, triggerConfig } from "@/lib/pipeline-runs/trigger";

export const dynamic = "force-dynamic";

/** Where the form may send the admin back to: the runs screen, or a page of the AI section (G24). Same-site paths only. */
function returnPath(raw: unknown): string {
  const p = typeof raw === "string" ? raw : "";
  return /^\/admin\/ai\/(?:[a-z0-9-]+\/){0,3}$/.test(p) ? p : "/admin/runs/";
}

const back = (done: string, id?: number, to = "/admin/runs/") =>
  new Response(null, {
    status: 303,
    headers: { location: `${to}?done=${done}${id ? `#run-${id}` : ""}`, "cache-control": "no-store" },
  });

/**
 * "הרצות" admin actions (HTML form post): approve an outline, reject it, run now. authorize → csrf → validate → act.
 * Approval stores HIS thesis (typed by him; the model's proposal is never copied in) and only the claims he ticked.
 */
export async function POST(req: Request) {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;
  const secret = appSecret();
  if (!secret) return notConfigured();
  if (!sameOrigin(req.headers.get("origin"), req.headers.get("host"))) return json({ error: "csrf" }, 403);
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  if (!verifyCsrfToken(secret, admin.user.uid, String(form.get("csrf") ?? ""))) return json({ error: "csrf" }, 403);
  const intent = String(form.get("intent") ?? "");
  const to = returnPath(form.get("return"));

  if (intent === "run-now") {
    const stage = Number(form.get("stage"));
    const mode = String(form.get("mode") ?? "all");
    if (!isStage(stage) || (mode !== "all" && !isPipelineMode(mode))) return json({ error: "invalid" }, 400);
    const cfg = triggerConfig();
    if (!cfg) return back("trigger-off", undefined, to);
    return back(`trigger-${await sendRunNow(cfg, { stage, mode })}`, undefined, to);
  }

  if (intent !== "approve" && intent !== "reject") return json({ error: "invalid" }, 400);
  const id = Number(form.get("run"));
  if (!Number.isInteger(id) || id <= 0) return json({ error: "invalid" }, 400);
  let store;
  try {
    store = await getRunStore();
  } catch {
    return unavailable();
  }
  if (!store) return notConfigured();
  try {
    if (intent === "reject") return back((await store.reject(id, new Date())) ? "rejected" : "stale", id, to);
    const thesis = String(form.get("thesis") ?? "").trim();
    const outline = String(form.get("outline") ?? "");
    if (!thesis) return back("no-thesis", id, to);
    if (thesis.length > LIMITS.thesis || outline.length > LIMITS.outline) return back("too-long", id, to);
    const kept = approvedOutline(outline);
    if (!kept.ok) return back("no-claim", id, to);
    return back((await store.approve(id, thesis, kept.outline, new Date())) ? "approved" : "stale", id, to);
  } catch {
    return unavailable();
  }
}

export { otherMethod as GET, otherMethod as HEAD, otherMethod as OPTIONS, otherMethod as PUT, otherMethod as PATCH, otherMethod as DELETE };
