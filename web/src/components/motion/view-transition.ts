"use client";

import { prefersReducedMotion } from "./reduced-motion";

// In-app (same root layout) View Transitions. Cross-mode switches are document navigations (each mode is its own
// root layout), and motion.css's `@view-transition { navigation: auto }` animates those with no script at all.

type VT = { ready: Promise<void>; finished: Promise<void>; updateCallbackDone: Promise<void> };
type DocWithVT = Document & { startViewTransition?: (cb: () => Promise<void> | void) => VT };

let settle: (() => void) | null = null;

/** Called by RouteSettled when the new route has rendered; ends the pending transition's update callback. */
export function settleTransition() {
  settle?.();
  settle = null;
}

/** Wraps `navigate` in document.startViewTransition where supported and motion is allowed; else just navigates. */
export function navigateWithTransition(navigate: () => void, timeoutMs = 1200): void {
  const doc = document as DocWithVT;
  if (!doc.startViewTransition || prefersReducedMotion()) {
    navigate();
    return;
  }
  try {
    const vt = doc.startViewTransition(
      () =>
        new Promise<void>((resolve) => {
          settle = resolve;
          navigate();
          window.setTimeout(resolve, timeoutMs); // never hold the page if the route never reports back
        }),
    );
    // A skipped or aborted transition rejects these; it is not an error worth a console line.
    vt.ready.catch(() => {});
    vt.finished.catch(() => {});
    vt.updateCallbackDone.catch(() => {});
  } catch {
    navigate();
  }
}

/** Runs a same-page DOM change (e.g. the theme switch) inside a View Transition when allowed. */
export function withTransition(change: () => void): void {
  const doc = document as DocWithVT;
  if (!doc.startViewTransition || prefersReducedMotion()) {
    change();
    return;
  }
  try {
    const vt = doc.startViewTransition(change);
    vt.ready.catch(() => {});
    vt.finished.catch(() => {});
    vt.updateCallbackDone.catch(() => {});
  } catch {
    change();
  }
}
