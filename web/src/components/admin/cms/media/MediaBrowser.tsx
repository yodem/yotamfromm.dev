"use client";
// The Media Library browser: search, filter by kind, a grid of every cover with its prompt and where it is used,
// an upload form, and "regenerate cover" for item covers (the local image pipeline). Used on /admin/media/ and,
// with `select`, inside the entry editor's cover dialog.
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { MEDIA_COPY as M } from "@/lib/cms/editor/copy";
import type { MediaEntry, MediaKind } from "@/lib/cms/editor/media";
import { foreignManagedCover } from "@/lib/cms/editor/fields";
import "./media.css";

export type { MediaEntry };

const KINDS: (MediaKind | "all")[] = ["all", "published", "staged", "library"];
const kb = (n: number) => `${Math.max(1, Math.round(n / 1024)).toLocaleString("he-IL")}KB`;

export default function MediaBrowser({
  csrf,
  select,
  regenerateFor,
}: {
  csrf: string;
  /** Selection mode (the cover dialog): staged covers of other items cannot be picked. */
  select?: { slug: string; onSelect: (m: MediaEntry) => void };
  /** Item slugs (by mode) that can be regenerated here: slug → mode. */
  regenerateFor?: Record<string, string>;
}) {
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<MediaKind | "all">("all");
  const [items, setItems] = useState<MediaEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [status, setStatus] = useState<{ text: string; alert?: boolean } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const ids = useId();

  const load = useCallback(async (query: string, k: string, signal?: AbortSignal) => {
    try {
      const res = await fetch(`/api/admin/media/?q=${encodeURIComponent(query)}&kind=${encodeURIComponent(k)}`, { signal, cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { items: MediaEntry[] };
      setItems(data.items);
      setFailed(false);
    } catch {
      if (!signal?.aborted) setFailed(true);
    }
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    const t = window.setTimeout(() => void load(q, kind, ctrl.signal), 250);
    return () => {
      ctrl.abort();
      window.clearTimeout(t);
    };
  }, [q, kind, load]);

  async function upload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    e.stopPropagation(); // never reaches the entry form this dialog is rendered under
    const form = e.currentTarget;
    const file = fileRef.current?.files?.[0];
    if (!file) return setStatus({ text: M.errors.empty, alert: true });
    const fd = new FormData(form);
    fd.set("csrf", csrf);
    setBusy("upload");
    setStatus({ text: M.uploading });
    try {
      const res = await fetch("/api/admin/media/", { method: "POST", body: fd });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: keyof typeof M.errors; entry?: MediaEntry };
      if (!res.ok || !data.ok) {
        setStatus({ text: M.errors[data.error ?? "unknown"] ?? M.errors.unknown, alert: true });
        return;
      }
      setStatus({ text: M.uploaded });
      form.reset();
      await load(q, kind);
      if (select && data.entry) select.onSelect(data.entry);
    } catch {
      setStatus({ text: M.errors.unknown, alert: true });
    } finally {
      setBusy(null);
    }
  }

  async function regenerate(m: MediaEntry) {
    const mode = m.slug ? regenerateFor?.[m.slug] ?? m.usedBy.find((u) => u.slug === m.slug)?.mode : undefined;
    if (!m.slug || !mode) return;
    setBusy(m.id);
    setStatus({ text: M.regenerating });
    try {
      const res = await fetch("/api/admin/media/regenerate/", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ csrf, mode, slug: m.slug }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: keyof typeof M.errors };
      setStatus(res.ok && data.ok ? { text: M.regenerated } : { text: M.errors[data.error ?? "unknown"] ?? M.errors.unknown, alert: true });
      await load(q, kind);
    } catch {
      setStatus({ text: M.errors.unknown, alert: true });
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="cms-media">
      <div className="cms-media-tools">
        <div className="cms-field">
          <label htmlFor={`${ids}-q`}>{M.search}</label>
          <input id={`${ids}-q`} type="search" dir="auto" value={q} aria-describedby={`${ids}-qh`} onChange={(e) => setQ(e.target.value)} />
          <p id={`${ids}-qh`} className="cms-hint">{M.searchHint}</p>
        </div>
        <fieldset className="cms-media-kinds">
          <legend>{M.filter}</legend>
          {KINDS.map((k) => (
            <label key={k} className="cms-check">
              <input type="radio" name={`${ids}-kind`} value={k} checked={kind === k} onChange={() => setKind(k)} />
              {k === "all" ? M.all : M.kinds[k]}
            </label>
          ))}
        </fieldset>
        <form className="cms-media-upload" onSubmit={upload} aria-labelledby={`${ids}-up`}>
          <h2 id={`${ids}-up`}>{M.upload}</h2>
          <p id={`${ids}-uh`} className="cms-hint">{M.uploadHint}</p>
          <div className="cms-field">
            <label htmlFor={`${ids}-file`}>{M.upload}</label>
            <input id={`${ids}-file`} ref={fileRef} name="file" type="file" accept="image/png,image/jpeg,image/webp" aria-describedby={`${ids}-uh`} required />
          </div>
          <div className="cms-field">
            <label htmlFor={`${ids}-name`}>{M.uploadName}</label>
            <input id={`${ids}-name`} name="name" dir="ltr" pattern="[a-z0-9\-]*" aria-describedby={`${ids}-nh`} />
            <p id={`${ids}-nh`} className="cms-hint">{M.uploadNameHint}</p>
          </div>
          <button type="submit" className="cms-btn" disabled={busy !== null}>
            {busy === "upload" ? M.uploading : M.uploadButton}
          </button>
        </form>
      </div>

      <p className={status?.alert ? "cms-note cms-media-status" : "cms-media-status"} role={status?.alert ? "alert" : "status"}>
        {status?.text ?? (items ? M.count(items.length) : M.loading)}
      </p>
      {failed ? <p role="alert" className="cms-note">{M.loadFailed}</p> : null}
      {items && items.length === 0 ? <p>{M.empty}</p> : null}

      {items && items.length ? (
        <ul className="cms-media-grid">
          {items.map((m) => {
            const othersStaged = Boolean(select && (m.kind === "staged" || foreignManagedCover(m.src, select.slug)) && m.slug !== select.slug);
            const canRegen = Boolean(m.slug && (regenerateFor?.[m.slug] || (!select && m.usedBy.some((u) => u.slug === m.slug))));
            return (
              <li key={m.id} className="cms-media-card" data-kind={m.kind}>
                <img src={m.thumb} alt={m.alt ?? ""} loading="lazy" width={320} height={180} className="cms-media-img" />
                <div className="cms-media-body">
                  <p className="cms-media-src">
                    <bdi dir="ltr">{m.src}</bdi>
                  </p>
                  <p className="cms-media-facts">
                    <span className="cms-status" data-status={m.kind === "published" ? "published" : "draft"}>{M.kinds[m.kind]}</span>
                    <span>{kb(m.bytes)}</span>
                    {m.provider ? <bdi dir="ltr">{m.provider}</bdi> : null}
                  </p>
                  <p className="cms-hint">
                    {m.usedBy.length ? (
                      <>
                        {M.usedBy} {m.usedBy.map((u) => u.title).join("، ")}
                      </>
                    ) : (
                      M.unused
                    )}
                  </p>
                  <details>
                    <summary>{M.prompt}</summary>
                    <p className="cms-prompt" dir="ltr">{m.prompt ?? M.noPrompt}</p>
                  </details>
                  <div className="cms-ed-actions">
                    {select ? (
                      <button type="button" className="cms-btn cms-btn-primary cms-btn-small" disabled={othersStaged} aria-label={M.selectFor(m.src)} onClick={() => select.onSelect(m)}>
                        {M.select}
                      </button>
                    ) : null}
                    {canRegen ? (
                      <button type="button" className="cms-btn cms-btn-small" disabled={busy !== null} onClick={() => void regenerate(m)}>
                        {busy === m.id ? M.regenerating : M.regenerate}
                      </button>
                    ) : null}
                  </div>
                  {othersStaged ? <p className="cms-hint">{M.otherItemsStaged}</p> : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
