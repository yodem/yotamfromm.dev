"use client";

// The browser half of <Analytics />: shows the banner when there is no stored choice, loads GA4 only after
// "לאשר", and reopens on CONSENT_OPEN_EVENT (ConsentSettings) so the choice can be changed at any time.
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { actionFor, CONSENT_OPEN_EVENT, loadGa, readConsent, revokeGa, writeConsent, type ConsentChoice, type StorageLike } from "./AnalyticsCore";
import { ConsentBanner } from "./ConsentBanner";
import { clickEvent, type ElLike } from "@/lib/analytics/click-map";
import { nextScrollMilestones } from "@/lib/analytics/scroll-depth";
import { clearInternal, consentChangeRevokes, gaEvent, internalParamOf, isInternal, rssFeedOf } from "@/lib/analytics/ga-events";

function storage(): StorageLike | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function AnalyticsClient({ gaId, locale = "he" }: { gaId: string; locale?: "he" | "en" }) {
  const [open, setOpen] = useState(false);
  const returnFocus = useRef<HTMLElement | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const param = internalParamOf(window.location.search);
    if (param === "clear") {
      clearInternal(storage());
      // gtag may already be loaded with the flag set on this page: unset it (never before gtag exists)
      const g = (window as unknown as { gtag?: unknown }).gtag;
      if (typeof g === "function") g("set", { traffic_type: undefined });
    }
    const action = actionFor(readConsent(storage()));
    if (action === "load") loadGa(gaId, window as never, document as never, { internal: isInternal(storage()) });
    else if (action === "ask") setOpen(true);
    const reopen = () => {
      returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setOpen(true);
    };
    // consent withdrawn (or localStorage cleared) in another tab revokes the gate here too (the storage event fires
    // only in the other tabs); sessionStorage events are ignored
    const onStorage = (e: StorageEvent) => {
      let local: Storage | null = null;
      try {
        local = window.localStorage;
      } catch {
        return;
      }
      if (e.storageArea !== local) return;
      if (consentChangeRevokes(e.key, e.newValue)) revokeGa(gaId, window as never, document as never);
    };
    window.addEventListener(CONSENT_OPEN_EVENT, reopen);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(CONSENT_OPEN_EVENT, reopen);
      window.removeEventListener("storage", onStorage);
    };
  }, [gaId]);

  // One delegated listener for RSS feed links (modifier clicks count: they open the feed in a new tab).
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      const a = e.target instanceof Element ? e.target.closest("a") : null;
      const href = a?.getAttribute("href");
      if (!href) return;
      const feed = rssFeedOf(href, window.location.href);
      if (feed) gaEvent("rss_click", { feed });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // Every click on a link or button (and the agent actions, the agent menu and its tooltip) goes through clickEvent,
  // which decides the event and keeps forms, comments and admin pages out. Capture phase, so a handler that stops
  // the click still counts; any button, any key that activates it.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target instanceof Element ? (e.target as unknown as ElLike) : null;
      const ev = clickEvent(target, window.location.href);
      if (ev) gaEvent(ev.name, ev.params);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // Whole-page scroll depth: 25/50/75/100 once each per page view, re-armed when the route changes.
  useEffect(() => {
    let sent: number[] = [];
    let frame = 0;
    const check = () => {
      frame = 0;
      const el = document.documentElement;
      for (const m of nextScrollMilestones(sent, window.scrollY, window.innerHeight, el.scrollHeight)) {
        if (gaEvent("scroll_depth", { percent: String(m) })) sent = [...sent, m];
      }
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(check);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [pathname]);

  const decide = useCallback(
    (choice: ConsentChoice) => {
      writeConsent(storage(), choice);
      if (choice === "granted") loadGa(gaId, window as never, document as never, { internal: isInternal(storage()) });
      else revokeGa(gaId, window as never, document as never);
      setOpen(false);
      returnFocus.current?.focus();
      returnFocus.current = null;
    },
    [gaId],
  );

  if (!open) return null;
  return <ConsentBanner onAccept={() => decide("granted")} onDecline={() => decide("denied")} locale={locale} />;
}

export default AnalyticsClient;
