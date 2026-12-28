"use client";
// The CMS entry editor (G23 part 2): a structured form for one content item, built from the collection's record in
// the registry (mode, types) and the item schema's fields; validation on blur with the same rules the server runs;
// slug auto-generated from the title on create; tags as chips; category and series pickers from the values the
// site already uses; the cover from the Media Library; the Markdown body with a live preview and chapter outline;
// a Draft / Published switch with Save and Publish; a Preview link; a local autosave; an unsaved-changes guard.
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EDITOR_COPY as T } from "@/lib/cms/editor/copy";
import {
  entryPath,
  FIELD_LABEL,
  FIELD_ORDER,
  validateDraft,
  validateField,
  type EntryDraft,
  type EntryType,
  type FieldErrors,
  type FieldName,
} from "@/lib/cms/editor/fields";
import type { EditorOptions } from "@/lib/cms/editor/options";
import { suggestSlug } from "@/lib/cms/editor/slug";
import CoverField, { type CoverValue } from "./CoverField";
import MarkdownEditor from "./MarkdownEditor";
import TagsInput from "./TagsInput";
import "./editor.css";

export interface EditorCollection {
  key: string;
  label: string;
  labelOne: string;
  mode: EntryDraft["mode"];
  types: EntryType[];
}

export interface EntryEditorProps {
  collection: EditorCollection;
  intent: "create" | "edit";
  initial: EntryDraft;
  options: EditorOptions;
  csrf: string;
  /** Hebrew names of the types and modes (components/admin/labels.ts). */
  typeNames: Record<EntryType, string>;
  modeName: string;
  /** Drafts are visible on this server (the local draft preview), so a draft's Preview link works here. */
  draftsVisible: boolean;
  coverThumb?: string;
  sourceLabel?: string;
  updatedAt?: string;
  canRegenerate: boolean;
  /** Just created (the redirect after the first save carries ?created=1). */
  justCreated?: boolean;
  /** The commit page of the save that created this entry (the redirect carries ?commit=<sha>), built server-side. */
  justCommitUrl?: string;
  /** The entry's version when the page loaded ("absent" for a new one); a save from a stale form is a conflict. */
  version: string;
}

type Notice = { text: string; alert?: boolean; extra?: string[]; commit?: string };

/** Only a GitHub commit page is linked, whatever the response says. */
const commitHref = (url: unknown): string | undefined =>
  typeof url === "string" && /^https:\/\/github\.com\/[^/\s]+\/[^/\s]+\/commit\/[0-9a-f]{40}$/.test(url) ? url : undefined;

const STORE_PREFIX = "cms-entry:v1:";

function storeGet(key: string): { draft: EntryDraft; at: number } | undefined {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return undefined;
    const v = JSON.parse(raw) as { draft?: EntryDraft; at?: number };
    return v.draft && typeof v.at === "number" ? { draft: v.draft, at: v.at } : undefined;
  } catch {
    return undefined;
  }
}
function storeSet(key: string, draft: EntryDraft) {
  try {
    window.localStorage.setItem(key, JSON.stringify({ draft, at: Date.now() }));
  } catch {
    /* storage blocked or full: autosave is a convenience */
  }
}
function storeDel(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

const fieldId = (f: FieldName) => (f === "coverAlt" ? "f-cover-alt" : `f-${f}`);

export default function EntryEditor(p: EntryEditorProps) {
  const router = useRouter();
  const [draft, setDraft] = useState<EntryDraft>(p.initial);
  const [baseline, setBaseline] = useState<string>(() => JSON.stringify(p.initial));
  const [intent, setIntent] = useState(p.intent);
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [slugTouched, setSlugTouched] = useState(p.intent === "edit" || Boolean(p.initial.slug));
  const [saving, setSaving] = useState(false);
  const [version, setVersion] = useState(p.version);
  const [notice, setNotice] = useState<Notice | null>(p.justCreated ? { text: T.saved(p.initial.status === "published"), commit: p.justCommitUrl } : null);
  const [restore, setRestore] = useState<{ draft: EntryDraft; at: number } | null>(null);
  const [thumb, setThumb] = useState<string | undefined>(p.coverThumb);
  const [showSummary, setShowSummary] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const storeKey = `${STORE_PREFIX}${p.collection.key}:${p.intent === "edit" ? p.initial.slug : `new:${p.initial.type}`}`;

  const ctx = useMemo(
    () => ({ intent, takenSlugs: p.options.takenSlugs, modes: [p.collection.mode], types: p.collection.types }),
    [intent, p.options.takenSlugs, p.collection.mode, p.collection.types],
  );
  const dirty = JSON.stringify(draft) !== baseline;

  // Offer a local draft left from an earlier session, if it differs from what the server has.
  useEffect(() => {
    const saved = storeGet(storeKey);
    if (saved && JSON.stringify(saved.draft) !== JSON.stringify(p.initial)) setRestore(saved);
  }, [storeKey, p.initial]);

  // Autosave while dirty (debounced).
  useEffect(() => {
    if (!dirty) return;
    const t = window.setTimeout(() => storeSet(storeKey, draft), 800);
    return () => window.clearTimeout(t);
  }, [draft, dirty, storeKey]);

  // Unsaved-changes protection: closing or reloading the tab, and following any link on the page.
  useEffect(() => {
    if (!dirty) return;
    const onBefore = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      if (!window.confirm(T.leaveConfirm)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onBefore);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBefore);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  const revalidate = useCallback(
    (name: FieldName, d: EntryDraft) => {
      setErrors((old) => {
        const e = validateField(name, d, ctx);
        const next = { ...old };
        if (e) next[name] = e;
        else delete next[name];
        return next;
      });
      setServerErrors((old) => {
        if (!(name in old)) return old;
        const next = { ...old };
        delete next[name];
        return next;
      });
    },
    [ctx],
  );

  const set = <K extends FieldName>(name: K, value: EntryDraft[K]) => {
    let next = { ...draft, [name]: value } as EntryDraft;
    if (name === "title" && !slugTouched && intent === "create") next = { ...next, slug: suggestSlug(String(value), p.options.takenSlugs) };
    if (name === "seriesSlug") {
      const s = p.options.series.find((x) => x.slug === String(value).trim());
      if (s && !next.seriesOrder) next = { ...next, seriesOrder: String(s.nextOrder) };
    }
    setDraft(next);
    if (touched[name]) revalidate(name, next);
    if (name === "title" && touched.slug) revalidate("slug", next);
    if (name === "seriesSlug" && touched.seriesOrder) revalidate("seriesOrder", next);
  };
  const blur = (name: FieldName) => () => {
    setTouched((t) => ({ ...t, [name]: true }));
    revalidate(name, draft);
  };

  const err = (name: FieldName) => (touched[name] || showSummary ? errors[name] : undefined) ?? serverErrors[name];
  const describe = (name: FieldName, hint: boolean) =>
    [hint ? `${fieldId(name)}-hint` : "", err(name) ? `${fieldId(name)}-err` : ""].filter(Boolean).join(" ") || undefined;

  async function save(publish: boolean) {
    const next: EntryDraft = publish ? { ...draft, status: "published" } : draft;
    if (publish) setDraft(next);
    const all = validateDraft(next, ctx);
    setErrors(all);
    setTouched(Object.fromEntries(FIELD_ORDER.map((f) => [f, true])));
    if (Object.keys(all).length) {
      setShowSummary(true);
      setNotice(null);
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    setShowSummary(false);
    setSaving(true);
    setNotice({ text: T.saving });
    storeSet(storeKey, next);
    try {
      const res = await fetch("/api/admin/entries/", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ csrf: p.csrf, intent, collection: p.collection.key, draft: next, version }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        fields?: FieldErrors;
        status?: "draft" | "published";
        cover?: string;
        index?: string;
        extras?: string;
        commit?: { sha?: string; url?: string };
        version?: string;
      };
      if (res.ok && data.ok) {
        if (typeof data.version === "string") setVersion(data.version); // the next save from this form starts here
        const extra: string[] = [];
        if (data.cover === "promoted") extra.push(T.coverPromoted);
        if (data.cover === "withdrawn") extra.push(T.coverWithdrawn);
        if (data.cover === "failed") extra.push(T.coverFailed);
        if (data.extras === "failed") extra.push(T.errors.extras);
        // The cover and source note were not written: keep the local draft and the unsaved state until a save succeeds.
        if (data.extras !== "failed") {
          setBaseline(JSON.stringify(next));
          storeDel(storeKey);
        }
        setServerErrors({});
        setNotice({ text: T.saved(data.status === "published"), extra, alert: extra.length > 0 && data.cover === "failed", commit: commitHref(data.commit?.url) });
        if (intent === "create") {
          setIntent("edit");
          setSlugTouched(true);
          router.replace(`/admin/content/${p.collection.key}/${next.slug}/?created=1${data.commit?.sha && /^[0-9a-f]{40}$/.test(data.commit.sha) ? `&commit=${data.commit.sha}` : ""}`);
        } else router.refresh();
        return;
      }
      if (res.status === 422 && data.fields) {
        setServerErrors(data.fields);
        setShowSummary(true);
        setNotice({ text: T.errors.invalid, alert: true });
        requestAnimationFrame(() => summaryRef.current?.focus());
        return;
      }
      const code =
        data.error && data.error in T.errors
          ? (data.error as keyof typeof T.errors)
          : res.status === 401
            ? "unauthorized"
            : res.status === 403
              ? data.error === "csrf" ? "csrf" : "forbidden"
              : res.status === 503
                ? "unavailable"
                : "unknown";
      if (code === "exists") setServerErrors({ slug: T.v.slugTaken });
      setNotice({ text: T.errors[code], alert: true });
    } catch {
      setNotice({ text: T.errors.network, alert: true });
    } finally {
      setSaving(false);
    }
  }

  const allErrors: FieldErrors = { ...(showSummary ? errors : {}), ...serverErrors };
  const errorList = FIELD_ORDER.filter((f) => allErrors[f]);
  const published = draft.status === "published";
  const path = entryPath(draft);
  const savedOnce = intent === "edit";
  const savedStatus = (JSON.parse(baseline) as EntryDraft).status;

  const field = (name: FieldName, label: string, control: React.ReactNode, hint?: string, className?: string) => (
    <div className={`cms-field${className ? ` ${className}` : ""}`}>
      <label htmlFor={fieldId(name)}>{label}</label>
      {control}
      {hint ? (
        <p id={`${fieldId(name)}-hint`} className="cms-hint">
          {hint}
        </p>
      ) : null}
      {err(name) ? (
        <p id={`${fieldId(name)}-err`} className="cms-error">
          {err(name)}
        </p>
      ) : null}
    </div>
  );
  const inputProps = (name: FieldName, hint: boolean) => ({
    id: fieldId(name),
    "aria-invalid": err(name) ? (true as const) : undefined,
    "aria-describedby": describe(name, hint),
    onBlur: blur(name),
  });

  return (
    <form
      className="cms-ed"
      noValidate
      aria-label={savedOnce ? T.editTitle : T.newTitle(p.collection.labelOne)}
      onSubmit={(e) => {
        e.preventDefault();
        void save(false);
      }}
    >
      {restore ? (
        <div className="cms-note cms-note-row" role="status">
          <span>{T.restoreFound(new Date(restore.at).toLocaleString("he-IL"))}</span>
          <button
            type="button"
            className="cms-btn cms-btn-small"
            onClick={() => {
              setDraft(restore.draft);
              setRestore(null);
            }}
          >
            {T.restore}
          </button>
          <button
            type="button"
            className="cms-btn cms-btn-small"
            onClick={() => {
              storeDel(storeKey);
              setRestore(null);
            }}
          >
            {T.discard}
          </button>
        </div>
      ) : null}

      {errorList.length ? (
        <div className="cms-summary" role="alert" tabIndex={-1} ref={summaryRef}>
          <p>{T.errorSummary(errorList.length)}</p>
          <ul>
            {errorList.map((f) => (
              <li key={f}>
                <a
                  href={`#${fieldId(f)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById(fieldId(f))?.focus();
                  }}
                >
                  {FIELD_LABEL[f] ?? f}: {allErrors[f]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {notice ? (
        <div className="cms-note" role={notice.alert ? "alert" : "status"}>
          <p>{notice.text}</p>
          {notice.extra?.map((x) => (
            <p key={x}>{x}</p>
          ))}
          {notice.commit ? (
            <p>
              {T.liveSoon}{" "}
              <a href={notice.commit} target="_blank" rel="noopener noreferrer">
                {T.viewCommit}
              </a>
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="cms-ed-layout">
        <div className="cms-ed-main">
          <section className="cms-ed-panel" aria-labelledby="cms-main-h">
            <h2 id="cms-main-h">{T.groupMain}</h2>
            {field("title", T.title, <input {...inputProps("title", false)} dir="auto" value={draft.title} onChange={(e) => set("title", e.target.value)} required />, undefined, "cms-ed-title")}
            <div className="cms-ed-grid">
              {field(
                "slug",
                T.slug,
                savedOnce ? (
                  <input {...inputProps("slug", true)} dir="ltr" value={draft.slug} readOnly />
                ) : (
                  <input
                    {...inputProps("slug", true)}
                    dir="ltr"
                    value={draft.slug}
                    inputMode="url"
                    autoComplete="off"
                    onChange={(e) => {
                      setSlugTouched(true);
                      set("slug", e.target.value.toLowerCase());
                    }}
                  />
                ),
                savedOnce ? T.slugLocked : T.slugHint,
                "cms-ed-wide",
              )}
              {field("summary", T.summary, <textarea {...inputProps("summary", true)} rows={2} dir="auto" value={draft.summary} onChange={(e) => set("summary", e.target.value)} />, T.summaryHint, "cms-ed-wide")}
              {draft.type === "article" || draft.abstract
                ? field("abstract", T.abstract, <textarea {...inputProps("abstract", true)} rows={4} dir="auto" value={draft.abstract} onChange={(e) => set("abstract", e.target.value)} />, T.abstractHint, "cms-ed-wide")
                : null}
            </div>
            <div className="cms-field">
              <label htmlFor="f-body">{T.body}</label>
              <p id="f-body-hint" className="cms-hint">
                {T.bodyHint}
              </p>
              <MarkdownEditor
                id="f-body"
                value={draft.body}
                onChange={(v) => set("body", v)}
                onBlur={blur("body")}
                csrf={p.csrf}
                describedBy={describe("body", true)}
                invalid={Boolean(err("body"))}
              />
              {err("body") ? (
                <p id="f-body-err" className="cms-error">
                  {err("body")}
                </p>
              ) : null}
            </div>
          </section>

          <section className="cms-ed-panel" aria-labelledby="cms-meta-h">
            <h2 id="cms-meta-h">{T.groupMeta}</h2>
            <div className="cms-ed-grid">
              <div className="cms-field">
                <span className="cms-label">{T.mode}</span>
                <p className="cms-readonly">{p.modeName}</p>
              </div>
              {field(
                "type",
                T.type,
                <select {...inputProps("type", false)} value={draft.type} onChange={(e) => set("type", e.target.value as EntryType)}>
                  {p.collection.types.map((t) => (
                    <option key={t} value={t}>
                      {p.typeNames[t]}
                    </option>
                  ))}
                </select>,
              )}
              {field(
                "category",
                T.category,
                <>
                  <input {...inputProps("category", true)} dir="auto" list="cms-categories" value={draft.category} onChange={(e) => set("category", e.target.value)} required />
                  <datalist id="cms-categories">
                    {p.options.categories.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </>,
                T.categoryHint,
              )}
              {field("publishedAt", T.publishedAt, <input {...inputProps("publishedAt", false)} type="date" dir="ltr" value={draft.publishedAt} onChange={(e) => set("publishedAt", e.target.value)} required />)}
              {field(
                "seriesSlug",
                T.series,
                <>
                  <input {...inputProps("seriesSlug", true)} dir="ltr" list="cms-series" value={draft.seriesSlug} autoComplete="off" onChange={(e) => set("seriesSlug", e.target.value)} />
                  <datalist id="cms-series">
                    {p.options.series.map((s) => (
                      <option key={s.slug} value={s.slug}>
                        {`${s.firstTitle} (${s.count})`}
                      </option>
                    ))}
                  </datalist>
                </>,
                T.seriesHint,
              )}
              {field("seriesOrder", T.seriesOrder, <input {...inputProps("seriesOrder", false)} type="number" min={1} step={1} dir="ltr" value={draft.seriesOrder} onChange={(e) => set("seriesOrder", e.target.value)} />)}
              {field("tags", T.tags, <TagsInput id="f-tags" value={draft.tags} onChange={(t) => set("tags", t)} onBlur={blur("tags")} suggestions={p.options.tags} describedBy={describe("tags", true)} invalid={Boolean(err("tags"))} />, T.tagsHint, "cms-ed-wide")}
              <div className="cms-field">
                <span className="cms-label">{T.source}</span>
                <p className="cms-readonly">{p.sourceLabel ? <bdi dir="ltr">{p.sourceLabel}</bdi> : T.sourceNone}</p>
              </div>
              {field("sourceNote", T.sourceNote, <input {...inputProps("sourceNote", true)} dir="auto" value={draft.sourceNote} onChange={(e) => set("sourceNote", e.target.value)} />, T.sourceNoteHint, "cms-ed-wide")}
            </div>
          </section>
        </div>

        <aside className="cms-ed-side" aria-label={T.groupPublish}>
          <section className="cms-ed-panel" aria-labelledby="cms-pub-h">
            <h2 id="cms-pub-h">{T.groupPublish}</h2>
            <p>
              <span className="cms-status" data-status={savedStatus}>
                {savedStatus === "published" ? T.published : T.draft}
              </span>
            </p>
            <button
              type="button"
              role="switch"
              aria-checked={published}
              aria-describedby="f-status-hint"
              className="cms-switch"
              onClick={() => set("status", published ? "draft" : "published")}
            >
              <span className="cms-switch-track" aria-hidden="true" />
              <span>{T.statusSwitch}</span>
            </button>
            <p id="f-status-hint" className="cms-hint">
              {T.statusHint}
            </p>
            <label className="cms-check">
              <input type="checkbox" checked={draft.comments} onChange={(e) => set("comments", e.target.checked)} />
              {T.comments}
            </label>
            <div className="cms-ed-actions">
              <button type="submit" className="cms-btn" disabled={saving}>
                {saving ? T.saving : T.save}
              </button>
              <button type="button" className="cms-btn cms-btn-primary" disabled={saving} onClick={() => void save(true)}>
                {T.publish}
              </button>
            </div>
            <p className="cms-ed-state" data-dirty={dirty} role="status">
              {dirty ? T.unsaved : T.allSaved}
            </p>
            {savedOnce ? (
              <p>
                <a href={path} target="_blank" rel="noopener" className="cms-btn cms-btn-small">
                  {T.preview}
                </a>
              </p>
            ) : (
              <p className="cms-hint">{T.previewNew}</p>
            )}
            {savedOnce && savedStatus === "draft" && !p.draftsVisible ? <p className="cms-hint">{T.previewDraftNote}</p> : null}
            {p.updatedAt ? (
              <p className="cms-hint">
                {T.updatedAt}: <bdi dir="ltr">{p.updatedAt}</bdi>
              </p>
            ) : null}
          </section>

          <CoverField
            draft={draft}
            thumb={thumb}
            csrf={p.csrf}
            canRegenerate={savedOnce && p.canRegenerate}
            altError={err("coverAlt")}
            onAlt={(a) => set("coverAlt", a)}
            onAltBlur={blur("coverAlt")}
            onPick={(v: CoverValue, t) => {
              setDraft((d) => ({ ...d, ...v }));
              setThumb(t);
            }}
          />
        </aside>
      </div>
    </form>
  );
}
