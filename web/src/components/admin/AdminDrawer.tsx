"use client";

import { useEffect, useId, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * The sidebar's phone drawer (r10b AD1). Below 64rem the sidebar is one bar with a menu button; the button opens the
 * grouped navigation in the page flow, under the bar, so it is always fully on screen (R-UX-36). From 64rem the
 * button is hidden and the navigation is always shown (admin.css). Without JavaScript the navigation simply stays
 * open: data-js is set only once this component has run.
 */
export default function AdminDrawer({ open: openLabel, close: closeLabel, children }: { open: string; close: string; children: React.ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const pathname = usePathname();
  useEffect(() => setReady(true), []);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <div className="adm-drawer" data-js={ready ? "" : undefined} data-open={open ? "" : undefined}>
      <button type="button" className="adm-drawer-button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true" focusable="false">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
        <span>{open ? closeLabel : openLabel}</span>
      </button>
      <div id={id} className="adm-drawer-panel">
        {children}
      </div>
    </div>
  );
}
