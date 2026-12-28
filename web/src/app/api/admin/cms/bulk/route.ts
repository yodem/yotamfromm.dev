import { revalidatePath } from "next/cache";
import { otherMethod, requireAdminApi } from "@/lib/admin-guard";
import { runBulk } from "@/lib/cms/bulk";
import { flushStore } from "@/lib/cms/editor/flush";
import { getCollection } from "@/lib/cms/collections";
import { parseListQuery, queryParams } from "@/lib/cms/list";
import { createBufferedStore, getContentStore } from "@/lib/content-store";
import { appSecret } from "@/lib/config";
import { sameOrigin, verifyCsrfToken } from "@/lib/csrf";
import { isEditorEnabled } from "@/lib/editor";
import { json, notConfigured } from "@/lib/http";

export const dynamic = "force-dynamic";

/** Form fields the list view sends; anything else is refused (strict allowlist). */
const FORM_FIELDS = new Set(["csrf", "collection", "action", "id", "category", "series", "checked", "return"]);

/** Fetch metadata: a cross-site request is refused even when it carries no Origin. */
const crossSite = (req: Request) => {
  const s = req.headers.get("sec-fetch-site");
  return s !== null && s !== "same-origin" && s !== "none";
};

/**
 * Bulk publish / unpublish / trash / set category / set series on a collection list (G23).
 * authorize (allowlist) → local editor only → Origin + Fetch-Metadata → CSRF → strict input → lib/cms/bulk.
 * HTML forms get a 303 back to the list with a summary; `accept: application/json` gets the per-entry results.
 */
export async function POST(req: Request) {
  const admin = await requireAdminApi(); // 401 signed out, 403 not the allowlisted admin, 503 not configured
  if (admin instanceof Response) return admin;
  if (!isEditorEnabled()) return notConfigured(); // local files, or the GitHub store on Vercel
  const secret = appSecret();
  if (!secret) return notConfigured();
  if (!sameOrigin(req.headers.get("origin"), req.headers.get("host")) || crossSite(req)) return json({ error: "csrf" }, 403);

  const wantsJson = (req.headers.get("accept") ?? "").includes("application/json");
  const isJson = (req.headers.get("content-type") ?? "").includes("application/json");
  let csrf = "";
  let input: Record<string, unknown>;
  let back = "";
  try {
    if (isJson) {
      const body = (await req.json()) as Record<string, unknown>;
      if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "invalid" }, 400);
      csrf = String(body.csrf ?? "");
      const { csrf: _c, ...rest } = body;
      input = rest;
    } else {
      const form = await req.formData();
      for (const k of form.keys()) if (!FORM_FIELDS.has(k)) return json({ error: "invalid" }, 400);
      csrf = String(form.get("csrf") ?? "");
      const action = String(form.get("action") ?? "");
      input = { collection: String(form.get("collection") ?? ""), action, ids: form.getAll("id").map(String) };
      // Only the label field the chosen action uses travels on; the other select's value is ignored.
      if (action === "setCategory") input.category = String(form.get("category") ?? "");
      if (action === "setSeries") input.series = String(form.get("series") ?? "");
      if (form.get("checked") === "1") input.checked = true;
      back = String(form.get("return") ?? "");
    }
  } catch {
    return json({ error: "invalid" }, 400);
  }
  if (!verifyCsrfToken(secret, admin.user.uid, csrf)) return json({ error: "csrf" }, 403);

  const store = createBufferedStore(getContentStore()); // the whole batch is one commit
  let commit: { sha: string; url: string } | undefined;
  let failure: "conflict" | "write" | undefined;
  let failStatus = 500;
  // The flush runs inside runBulk's serialised turn: load, change and commit are one step, never interleaved.
  const finish = async (r: Awaited<ReturnType<typeof runBulk>>) => {
    if (!r.ok) return;
    const n = r.results.filter((x) => x.outcome === "updated" || x.outcome === "trashed").length;
    const flushed = await flushStore(store, `content(admin): ${String(input.action)} ${String(input.collection)} (${n} items)`);
    if (flushed.ok) commit = flushed.commit;
    else {
      failure = flushed.error;
      failStatus = flushed.status;
    }
  };
  const result = await runBulk(input, { store, finish });
  if (result.ok && !failure && result.changed) revalidatePath("/", "layout");
  if (failure) {
    if (wantsJson) return json({ error: failure }, failStatus);
  } else if (wantsJson) return json(commit ? { ...result, commit } : result, result.ok ? 200 : 400);

  const c = getCollection(String(input.collection ?? ""));
  if (!c) return json({ error: "invalid" }, 400);
  // The way back keeps the view's filters, re-read through the allowlist (never a raw string), from the first page.
  const view = parseListQuery(c, Object.fromEntries(new URLSearchParams(back.startsWith("?") ? back.slice(1) : back)));
  const p = queryParams(c, { ...view, cursor: undefined });
  if (failure) p.set("error", failure);
  else if (!result.ok) p.set("error", result.error);
  else {
    if (commit) p.set("commit", commit.sha);
    p.set("done", String(input.action));
    const tally = new Map<string, number>();
    for (const r of result.results) tally.set(r.outcome, (tally.get(r.outcome) ?? 0) + 1);
    p.set("res", [...tally].map(([k, n]) => `${k}:${n}`).join(","));
    const stuck = result.results.filter((r) => r.outcome === "blocked-safety" || r.outcome === "held-flags" || r.outcome.endsWith("failed"));
    if (stuck.length) p.set("stuck", stuck.slice(0, 20).map((r) => r.id).join(","));
  }
  return new Response(null, {
    status: 303,
    headers: { location: `/admin/content/${c.key}/?${p.toString()}#cms-result`, "cache-control": "no-store" },
  });
}

export { otherMethod as GET, otherMethod as HEAD, otherMethod as OPTIONS, otherMethod as PUT, otherMethod as PATCH, otherMethod as DELETE };
