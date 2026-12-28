"use client";

import { useEffect, useState } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

/** True when the visitor asked for less motion, or when it cannot be known (no matchMedia): motion is opt-in. */
export function prefersReducedMotion(): boolean {
  try {
    return typeof window === "undefined" || !window.matchMedia || window.matchMedia(QUERY).matches;
  } catch {
    return true;
  }
}

/** React hook form. `true` on the server and the first client render, so markup never differs at hydration. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia?.(QUERY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the media query after hydration
    setReduced(mq ? mq.matches : true);
    if (!mq) return;
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

/** A duration token (e.g. "18ms", "0.25s") read from CSS, in ms, so timings live in DESIGN.md only. */
export function cssMs(el: Element, token: string, fallback: number): number {
  const raw = getComputedStyle(el).getPropertyValue(token).trim();
  const n = parseFloat(raw);
  if (!Number.isFinite(n)) return fallback;
  return raw.endsWith("ms") ? n : raw.endsWith("s") ? n * 1000 : n;
}
