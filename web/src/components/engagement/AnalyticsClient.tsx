"use client";

// The browser half of <Analytics />: shows the banner when there is no stored choice, loads GA4 only after
// "לאשר", and reopens on CONSENT_OPEN_EVENT (ConsentSettings) so the choice can be changed at any time.
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { actionFor, CONSENT_OPEN_EVENT, holdGa, loadGaOn, mayAsk, readConsent, revokeGa, visitOf, watchPastHero, writeConsent, type ConsentChoice, type StorageLike, type Visit } from "./AnalyticsCore";
import { ConsentBanner } from "./ConsentBanner";
import { clickEvent, type ElLike } from "@/lib/analytics/click-map";
import { nextScrollMilestones } from "@/lib/analytics/scroll-depth";
import { isSearchPath } from "@/lib/search/paths";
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
  // On the home the question waits until the visitor has scrolled past the hero, so it never covers the verse there.
  // What the observer saw belongs to one visit: the visit is derived while rendering (React re-renders at once, before
  // anything reaches the screen), so a new route never shows what an earlier one allowed.
  const [lastVisit, setLastVisit] = useState<Visit>({ path: pathname, id: 0 });
  const visit = visitOf(lastVisit, pathname);
  if (visit !== lastVisit) setLastVisit(visit);
  const [passedVisit, setPassedVisit] = useState<number | null>(null);

  useEffect(() => {
    const param = internalParamOf(window.location.search);
    if (param === "clear") {
      clearInternal(storage());
      // gtag may already be loaded with the flag set on this page: unset it (never before gtag exists)
      const g = (window as unknown as { gtag?: unknown }).gtag;
      if (typeof g === "function") g("set", { traffic_type: undefined });
    }
    if (actionFor(readConsent(storage())) === "ask") setOpen(true);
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

  // Load on arrival, or on the first page after a search page (which loads nothing).
  useEffect(() => {
    if (actionFor(readConsent(storage())) === "load") loadGaOn(window.location.pathname, gaId, window as never, document as never, { internal: isInternal(storage()) });
  }, [gaId, pathname]);

  // Back or forward to a search page: off before the tag hears of it (capture runs first), not only once the page is
  // mounted. The page puts the switch back when it leaves.
  useEffect(() => {
    const onPop = () => {
      if (isSearchPath(window.location.pathname)) holdGa(gaId, window as never);
    };
    window.addEventListener("popstate", onPop, true);
    return () => window.removeEventListener("popstate", onPop, true);
  }, [gaId]);

  useEffect(() => {
    if (!open || visit.path !== "/") return;
    return watchPastHero(document, window.IntersectionObserver, (past) => setPassedVisit(past ? visit.id : null));
  }, [open, visit.path, visit.id]);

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
      if (choice === "granted") loadGaOn(window.location.pathname, gaId, window as never, document as never, { internal: isInternal(storage()) });
      else revokeGa(gaId, window as never, document as never);
      setOpen(false);
      returnFocus.current?.focus();
      returnFocus.current = null;
    },
    [gaId],
  );

  if (!open || !mayAsk(visit, passedVisit)) return null;
  return <ConsentBanner onAccept={() => decide("granted")} onDecline={() => decide("denied")} locale={locale} />;
}

export default AnalyticsClient;
