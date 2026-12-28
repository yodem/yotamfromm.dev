"use client";

// The share menu (2026-11-03). A disclosure like the export panel (ExportPanelClient.tsx) with its own class names
// (share-*) that export.css styles alongside the export-*: a popover under the button from 48rem, a modal bottom
// sheet over a backdrop below it (dialog semantics, focus moves in, Tab stays inside, the rest of the page is inert,
// Escape or the backdrop closes and focus returns to the button). On a phone with the Web Share API the button first
// opens the system share sheet; if that fails for any reason the menu opens instead. "Copy link" is first; the networks
// are plain links (share-links.ts).
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { copyText } from "@/lib/agents/clipboard";
import { gaEvent } from "@/lib/analytics/ga-events";
import "../export/export.css";
import { ShareIcon } from "./share-icons";
import { copyView, nativeShareOrMenu, type CopyStatus } from "./share-logic";
import { SHARE_NETWORKS, shareHref, type ShareNetwork } from "./share-links";

export interface ShareCopy {
  button: string;
  copyLink: string;
  copied: string;
  copyFailed: string;
  close: string;
  networks: Record<ShareNetwork, string>;
}

export default function ShareClient({ url, title, copy: C }: { url: string; title: string; copy: ShareCopy }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<CopyStatus>("");
  const [sheet, setSheet] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const panelId = `${id}-share`;

  const close = useCallback((refocus: boolean) => {
    setOpen(false);
    if (refocus) button.current?.focus();
  }, []);

  // Click outside closes; the breakpoint decides popover or sheet (followed while open).
  useEffect(() => {
    if (!open) {
      setSheet(false);
      return;
    }
    const onDown = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) close(false);
    };
    const mq = window.matchMedia("(min-width: 48rem)");
    const sync = () => setSheet(!mq.matches);
    sync();
    mq.addEventListener("change", sync);
    document.addEventListener("pointerdown", onDown);
    return () => {
      mq.removeEventListener("change", sync);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open, close]);

  // Escape closes in both forms; in the sheet, focus moves in and Tab stays inside.
  useEffect(() => {
    if (!open) return;
    const panel = document.getElementById(panelId);
    const items = () => [...(panel?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? [])];
    if (sheet) items()[0]?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close(true);
        return;
      }
      if (!sheet || e.key !== "Tab") return;
      const list = items();
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      const inside = panel?.contains(document.activeElement);
      if (e.shiftKey && (!inside || document.activeElement === first)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (!inside || document.activeElement === last)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, sheet, panelId, close]);

  // The sheet is modal: every sibling along the way from <body> to this control is inert while it is open; only what
  // this effect changed is restored.
  useEffect(() => {
    if (!open || !sheet || !root.current) return;
    const changed: HTMLElement[] = [];
    for (let node: HTMLElement | null = root.current; node && node !== document.documentElement; node = node.parentElement) {
      for (const sib of node.parentElement?.children ?? []) {
        if (sib === node || !(sib instanceof HTMLElement) || sib.inert || /^(SCRIPT|STYLE|LINK)$/.test(sib.tagName)) continue;
        sib.inert = true;
        changed.push(sib);
      }
    }
    return () => {
      for (const el of changed) el.inert = false;
    };
  }, [open, sheet]);

  async function onToggle() {
    if (open) return close(false);
    const env = {
      coarse: window.matchMedia("(pointer: coarse)").matches,
      share: typeof navigator.share === "function" ? navigator.share.bind(navigator) : undefined,
    };
    if ((await nativeShareOrMenu(env, { title, url })) === "shared") {
      gaEvent("share", { method: "native", content_type: "page" });
      return;
    }
    setStatus("");
    setOpen(true);
  }

  async function onCopy() {
    const ok = await copyText(url);
    setStatus(ok ? "copied" : "failed");
    if (ok) gaEvent("share", { method: "copy_link", content_type: "page" });
  }

  const view = copyView(status, C);

  return (
    <div className="share" ref={root}>
      <button
        ref={button}
        type="button"
        className="share-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <svg className="share-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="18" cy="5" r="2.5" />
          <circle cx="6" cy="12" r="2.5" />
          <circle cx="18" cy="19" r="2.5" />
          <path d="M8.2 10.9 15.8 6.6M8.2 13.1l7.6 4.3" />
        </svg>
        {C.button}
      </button>
      {open && sheet ? <div className="share-backdrop" onClick={() => close(true)} aria-hidden="true" /> : null}
      <div
        id={panelId}
        className="share-panel"
        hidden={!open}
        role={open && sheet ? "dialog" : "region"}
        aria-modal={open && sheet ? true : undefined}
        aria-label={C.button}
      >
        <button type="button" className="share-action share-primary share-copy" onClick={onCopy}>
          {view.buttonLabel}
        </button>
        {view.visibleError ? <p className="share-status">{view.visibleError}</p> : null}
        <ul className="share-list">
          {SHARE_NETWORKS.map((n) => (
            <li key={n}>
              <a
                className="share-action"
                aria-label={C.networks[n]}
                title={C.networks[n]}
                href={shareHref(n, url, title)}
                target={n === "email" ? undefined : "_blank"}
                rel="noopener noreferrer"
                onClick={() => gaEvent("share", { method: n, content_type: "page" })}
              >
                <ShareIcon network={n} />
                <span className="share-net-label">{C.networks[n]}</span>
              </a>
            </li>
          ))}
        </ul>
        {sheet ? (
          <button type="button" className="share-action" onClick={() => close(true)}>
            {C.close}
          </button>
        ) : null}
        <p className="visually-hidden" role="status" aria-live="polite">
          {view.live}
        </p>
      </div>
    </div>
  );
}
