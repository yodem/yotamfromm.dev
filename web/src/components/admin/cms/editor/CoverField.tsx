"use client";
// The cover panel: the current image, its alt text and prompt, "choose from the Media Library" (a modal dialog with
// the library browser), "remove", and "regenerate cover" through the local image pipeline.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import MediaBrowser, { type MediaEntry } from "@/components/admin/cms/media/MediaBrowser";
import { EDITOR_COPY as T, MEDIA_COPY as M } from "@/lib/cms/editor/copy";
import type { CoverProvider, EntryDraft } from "@/lib/cms/editor/fields";

export interface CoverValue {
  coverSrc: string;
  coverAlt: string;
  coverPrompt: string;
  coverProvider: CoverProvider;
}

export default function CoverField({
  draft,
  thumb,
  onPick,
  onAlt,
  onAltBlur,
  altError,
  csrf,
  canRegenerate,
}: {
  draft: EntryDraft;
  thumb: string | undefined;
  onPick: (v: CoverValue, thumb: string | undefined) => void;
  onAlt: (alt: string) => void;
  onAltBlur: () => void;
  altError?: string;
  csrf: string;
  /** Saved entries with an image brief only. */
  canRegenerate: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  // The dialog is portalled to <body>: a <form> inside the entry form would submit (save or publish) the entry.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [regen, setRegen] = useState<{ text: string; alert?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false); // the library loads only while the dialog is open
  const openDialog = () => {
    setOpen(true);
    dialog.current?.showModal();
  };
  const staged = Boolean(draft.coverSrc && thumb?.startsWith("/api/admin/media/file/"));

  const pick = (m: MediaEntry) => {
    onPick(
      { coverSrc: m.src, coverAlt: draft.coverAlt || m.alt || "", coverPrompt: m.prompt ?? "", coverProvider: m.provider ?? "manual" },
      m.thumb,
    );
    dialog.current?.close();
  };

  async function regenerate() {
    setBusy(true);
    setRegen({ text: T.coverRegenerating });
    try {
      const res = await fetch("/api/admin/media/regenerate/", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ csrf, mode: draft.mode, slug: draft.slug }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: keyof typeof M.errors; entry?: MediaEntry };
      if (!res.ok || !data.ok) {
        setRegen({ text: M.errors[data.error ?? "unknown"] ?? M.errors.unknown, alert: true });
        return;
      }
      if (data.entry) pick(data.entry);
      setRegen({ text: T.coverRegenerated });
    } catch {
      setRegen({ text: M.errors.unknown, alert: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="cms-ed-panel" aria-labelledby="cms-cover-h">
      <h2 id="cms-cover-h">{T.groupCover}</h2>
      {draft.coverSrc && thumb ? (
        <img className="cms-cover-img" src={thumb} alt={draft.coverAlt} width={320} height={180} />
      ) : (
        <p className="cms-cover-empty">{draft.coverSrc ? <bdi dir="ltr">{draft.coverSrc}</bdi> : T.coverNone}</p>
      )}
      {staged ? <p className="cms-hint">{T.coverStagedNote}</p> : null}
      <div className="cms-ed-actions">
        <button type="button" className="cms-btn cms-btn-small" onClick={openDialog}>
          {T.coverChoose}
        </button>
        {draft.coverSrc ? (
          <button type="button" className="cms-btn cms-btn-small" onClick={() => onPick({ coverSrc: "", coverAlt: "", coverPrompt: "", coverProvider: "manual" }, undefined)}>
            {T.coverRemove}
          </button>
        ) : null}
        {canRegenerate ? (
          <button type="button" className="cms-btn cms-btn-small" disabled={busy} onClick={() => void regenerate()}>
            {busy ? T.coverRegenerating : T.coverRegenerate}
          </button>
        ) : null}
      </div>
      {regen ? (
        <p className={regen.alert ? "cms-note" : "cms-hint"} role={regen.alert ? "alert" : "status"}>
          {regen.text}
        </p>
      ) : null}
      {draft.coverSrc ? (
        <>
          <div className="cms-field">
            <label htmlFor="f-cover-alt">{T.coverAlt}</label>
            <textarea
              id="f-cover-alt"
              rows={2}
              dir="auto"
              value={draft.coverAlt}
              aria-invalid={altError ? true : undefined}
              aria-describedby={`f-cover-alt-hint${altError ? " f-cover-alt-err" : ""}`}
              onChange={(e) => onAlt(e.target.value)}
              onBlur={onAltBlur}
            />
            <p id="f-cover-alt-hint" className="cms-hint">{T.coverAltHint}</p>
            {altError ? <p id="f-cover-alt-err" className="cms-error">{altError}</p> : null}
          </div>
          {draft.coverPrompt ? (
            <details>
              <summary>{T.coverPrompt}</summary>
              <p className="cms-prompt" dir="ltr">{draft.coverPrompt}</p>
            </details>
          ) : null}
        </>
      ) : null}
      {mounted ? createPortal(
      <dialog ref={dialog} className="cms-dialog" aria-labelledby="cms-cover-dialog-h" onClose={() => setOpen(false)}>
        <div className="cms-dialog-head">
          <h2 id="cms-cover-dialog-h">{T.coverDialog}</h2>
          <button type="button" className="cms-btn cms-btn-small" onClick={() => dialog.current?.close()}>
            {T.close}
          </button>
        </div>
        <div className="cms-dialog-body">
          {open ? (
            <MediaBrowser csrf={csrf} select={{ slug: draft.slug, onSelect: pick }} regenerateFor={canRegenerate ? { [draft.slug]: draft.mode } : undefined} />
          ) : null}
        </div>
      </dialog>,
      document.body,
      ) : null}
    </section>
  );
}
