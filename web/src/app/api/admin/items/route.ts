import { revalidatePath } from "next/cache";
import { otherMethod, requireAdminApi } from "@/lib/admin-guard";
import { appSecret } from "@/lib/config";
import { sameOrigin, verifyCsrfToken } from "@/lib/csrf";
import { flushStore } from "@/lib/cms/editor/flush";
import { checkVersion } from "@/lib/cms/editor/version";
import { changedText, checkSafety, loadPatterns, nameText } from "@/lib/cms/safety";
import { createBufferedStore, getContentStore } from "@/lib/content-store";
import { isEditorEnabled, itemForm, readItemFrom, saveItem, syncCover } from "@/lib/editor";
import { json, notConfigured } from "@/lib/http";
import { MODES } from "@/lib/schema";

export const dynamic = "force-dynamic";

const back = (qs: string) =>
  new Response(null, { status: 303, headers: { location: `/admin/content/item/?${qs}`, "cache-control": "no-store" } });

/**
 * Save one v3 content item (HTML form post). authorize → csrf → validate (field allowlist) → safety gate →
 * version (stale form) → ContentItem → write.
 */
export async function POST(req: Request) {
  const admin = await requireAdminApi(); // 401 signed out, 403 not the allowlisted admin
  if (admin instanceof Response) return admin;
  if (!isEditorEnabled()) return notConfigured(); // local files, or the GitHub store on Vercel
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

  const text = (k: string) => String(form.get(k) ?? "");
  const parsed = itemForm.safeParse({
    intent: text("intent"),
    mode: text("mode"),
    slug: text("slug"),
    type: text("type"),
    title: text("title"),
    summary: text("summary"),
    category: text("category"),
    seriesSlug: text("seriesSlug"),
    seriesOrder: text("seriesOrder"),
    tags: text("tags"),
    status: text("status"),
    publishedAt: text("publishedAt"),
    comments: form.get("comments") === "on",
    abstract: text("abstract"),
    body: text("body"),
  });
  const mode = (MODES as readonly string[]).includes(text("mode")) ? text("mode") : MODES[0];
  if (!parsed.success) {
    const at = /^[a-z0-9][a-z0-9-]{0,80}$/.test(text("slug")) && text("intent") === "edit" ? `&slug=${text("slug")}` : "";
    return back(`mode=${mode}${at}&error=invalid`);
  }
  const f = parsed.data;
  const here = `mode=${f.mode}${f.intent === "edit" ? `&slug=${f.slug}` : ""}`;
  // The same gate as the CMS editor, before anything is written (fails closed without patterns). Drafts too: the
  // content repo is public, so a saved draft can be read at once. A draft is scanned for what it changes, so an item
  // with a match already in the repo can still be taken down.
  const store = createBufferedStore(getContentStore()); // one admin save = one commit
  const old = f.status === "draft" && f.intent === "edit" ? await readItemFrom(store, f.mode, f.slug).catch(() => undefined) : undefined;
  // The slug is a public path and part of the commit message; the series slug is a public path too.
  const written = changedText([
    [nameText(f.slug), old && nameText(old.slug)], [nameText(f.seriesSlug), old?.series && nameText(old.series.slug)],
    [f.title, old?.title], [f.summary, old?.summary], [f.abstract, old?.abstract], [f.category, old?.category],
    [f.tags, old?.tags.join(", ")], [f.body, old?.body],
  ]);
  if (!checkSafety(written, loadPatterns()).ok) return back(`${here}&error=safety`);
  // Unpublish: the public cover comes down FIRST. If that fails, nothing is saved, so the item never ends up a draft
  // with its cover still public. (Publish promotes after the save: a failure there only leaves the cover missing.)
  const v = await checkVersion(store, f.mode, f.slug, form.get("version"));
  // A new-item form carries "absent", so a slug that is already taken fails this check: say "exists", not "conflict".
  if (v !== "ok") return back(`${here}&error=${v === "conflict" && f.intent === "create" ? "exists" : v}`);
  let cover = "none";
  if (f.status === "draft") {
    try {
      cover = await syncCover({ slug: f.slug, status: "draft" }, undefined, store);
    } catch {
      return back(`${here}&error=cover`);
    }
  }
  const saved = await saveItem(f, store);
  if (!saved.ok) return back(`${here}&error=${saved.error}`);
  if (f.status === "published") {
    try {
      cover = await syncCover({ slug: f.slug, status: "published" }, undefined, store);
    } catch {
      cover = "failed"; // the item is saved and published; the page says its cover was not copied
    }
  }
  const flushed = await flushStore(store, `content(admin): ${f.intent} ${f.mode}/${f.slug}`);
  if (!flushed.ok) return back(`${here}&error=${flushed.error}`);
  revalidatePath("/", "layout"); // create, edit, publish and unpublish all change what the public pages show
  return back(`mode=${f.mode}&slug=${f.slug}&saved=1${cover === "none" ? "" : `&cover=${cover}`}${flushed.commit ? `&commit=${flushed.commit.sha}` : ""}`);
}

export { otherMethod as GET, otherMethod as HEAD, otherMethod as OPTIONS, otherMethod as PUT, otherMethod as PATCH, otherMethod as DELETE };
