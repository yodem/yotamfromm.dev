"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

// The header's one row, below 64rem, becomes a drawer (R-UX-21): a "תפריט" button (text, icon, border) opens the
// panel (the section links and the mode switch) from the inline-start side, over an overlay. It traps focus, closes on
// Esc and on an overlay click, and returns focus to the button. From 64rem the panel is part of the row and the
// button is hidden. Before hydration the panel is closed (one row at any width); without JavaScript a <noscript> rule keeps it in the
// flow, so the nav stays reachable.
const DESKTOP = "(min-width: 64rem)";
const FOCUSABLE = 'a[href], input:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function MenuPanel({ label, close, search, children }: { label: string; close: string; search?: ReactNode; children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- collapse only once JS is running
    setReady(true);
  }, []);

  const pathname = usePathname();
  const shut = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) button.current?.focus();
  }, []);

  // The layout persists across navigations, so a section link does not remount the drawer: close it when the path changes.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the route changed: the drawer must not outlive it
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const wide = window.matchMedia(DESKTOP);
    const onWide = () => wide.matches && setOpen(false);
    wide.addEventListener("change", onWide);
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    panel.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    return () => {
      wide.removeEventListener("change", onWide);
      html.style.overflow = before;
    };
  }, [open]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!open) return;
    if (e.key === "Escape") {
      e.preventDefault();
      shut(true);
      return;
    }
    if (e.key !== "Tab") return;
    const items = Array.from(panel.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <>
      <noscript>
        <style>{`@media (max-width:63.999rem){.menu-panel:not([data-ready]){display:flex;flex-direction:column;gap:1rem}.menu-button{display:none}}`}</style>
      </noscript>
      <button
        ref={button}
        type="button"
        className="menu-button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => (open ? shut(false) : setOpen(true))}
      >
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span>{label}</span>
      </button>
      {ready && open && <div className="menu-overlay" aria-hidden="true" onClick={() => shut(true)} />}
      <div
        ref={panel}
        className="menu-panel"
        id={id}
        data-ready={ready ? "true" : undefined}
        data-collapsed={ready && !open ? "true" : undefined}
        onKeyDown={onKeyDown}
        onClick={(e) => {
          // activating any link inside the panel closes the drawer at once (the pathname effect covers the rest)
          if ((e.target as HTMLElement).closest?.("a[href]")) shut(false);
        }}
        // a search sent from the menu closes it: on a search page the results change under it
        onSubmit={() => shut(false)}
      >
        {ready && (
          <button type="button" className="menu-close" onClick={() => shut(true)} aria-label={close}>
            <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        )}
        {ready && search}
        {children}
      </div>
    </>
  );
}
