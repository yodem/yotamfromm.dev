"use client";

// Reading depth for one post (GA4). Renders only an empty, out-of-flow anchor right after the body, used to find that
// body (its previous sibling, measured only when it has the `prose` class). Everything is read from the body's own
// client rectangle: document-relative top and height for the milestones, and its bottom edge against the viewport for
// "the end is in view" (no sentinel geometry: an absolutely placed element sits at a grid container's start).
// The decisions live in lib/analytics/read-depth.ts; this feeds it inputs on scroll/resize (rAF-throttled), on
// visibility changes and every 5 s while not complete (so the 15 s rule can trigger without a scroll). Events go
// through gaEvent, which sends nothing before consent; 75 is acknowledged only when gaEvent really sent it, and
// article_complete waits for that.
import { useEffect, useRef } from "react";
import { gaEvent } from "@/lib/analytics/ga-events";
import { ackSent75, bodyEndInView, INITIAL_READ_STATE, nextReadEvents, type ReadState } from "@/lib/analytics/read-depth";

const RECHECK_MS = 5000;

export default function ReadProgress() {
  const anchor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const body = anchor.current?.previousElementSibling as HTMLElement | null | undefined;
    // only a prose body is measured; anything else (a stray sibling) sends nothing
    if (!body || !body.classList?.contains("prose")) return;
    let state: ReadState = INITIAL_READ_STATE;
    let frame = 0;
    const started = Date.now();

    const check = () => {
      frame = 0;
      if (state.complete) return;
      const r = body.getBoundingClientRect();
      const out = nextReadEvents(state, {
        top: r.top + window.scrollY,
        height: r.height,
        viewportBottom: window.scrollY + window.innerHeight,
        endInView: bodyEndInView(r, window.innerHeight),
        visible: document.visibilityState === "visible",
        elapsedMs: Date.now() - started,
      });
      state = out.state;
      for (const e of out.events) {
        if (e.name === "article_progress") {
          if (gaEvent(e.name, { percent: e.percent }) && e.percent === "75") state = ackSent75(state);
        } else gaEvent(e.name);
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    document.addEventListener("visibilitychange", schedule);
    const timer = window.setInterval(schedule, RECHECK_MS);
    schedule();
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      document.removeEventListener("visibilitychange", schedule);
      window.clearInterval(timer);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return <div ref={anchor} aria-hidden="true" className="ga-end" />;
}
