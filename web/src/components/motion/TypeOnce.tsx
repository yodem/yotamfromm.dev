"use client";

import { useEffect, useRef, useState } from "react";
import { cssMs, prefersReducedMotion } from "./reduced-motion";

export interface TypedLine {
  text: string;
  /** Class for the line (e.g. "tl-cmd"); the Terminal maps transcript kinds onto these. */
  className?: string;
  /** Lines typed character by character (commands). Others appear whole, one `--type-line` step each. */
  typed?: boolean;
  /** A prompt shown before the line as soon as the line starts (e.g. "$ "), not typed. */
  prompt?: string;
}

/**
 * Types a recorded transcript once, the first time it scrolls into view. The full text is in the server HTML and
 * stays visible without JS, with reduced motion, and in print. While typing, the untyped rest keeps its space
 * (visibility hidden, so nothing shifts) and assistive tech reads the whole transcript from a hidden copy.
 * Timings come from DESIGN.md tokens: --type-char, --type-line, --type-max.
 */
export default function TypeOnce({ lines, className }: { lines: TypedLine[]; className?: string }) {
  const ref = useRef<HTMLPreElement>(null);
  // null = show everything (server render, first client render, no motion, done)
  const [shown, setShown] = useState<number | null>(null);
  const total = lines.reduce((n, l) => n + l.text.length, 0);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || typeof IntersectionObserver === "undefined") return;
    let timer = 0;
    let cancelled = false;
    const charMs = cssMs(el, "--type-char", 18);
    const lineMs = cssMs(el, "--type-line", 220);
    const maxMs = cssMs(el, "--type-max", 3600);
    // Steps: typed lines advance one character per step, whole lines in one step. Scaled to fit --type-max.
    const plan: number[] = [];
    const kinds: boolean[] = [];
    let at = 0;
    for (const l of lines) {
      if (l.typed) for (let i = 1; i <= l.text.length; i++) (plan.push(at + i), kinds.push(true));
      else (plan.push(at + l.text.length), kinds.push(false));
      at += l.text.length;
    }
    const natural = kinds.reduce((ms, typed) => ms + (typed ? charMs : lineMs), 0);
    const scale = natural > maxMs ? maxMs / natural : 1;
    const delays = kinds.map((typed) => (typed ? charMs : lineMs) * scale);

    function run(step: number) {
      if (cancelled) return;
      if (step >= plan.length) {
        setShown(null);
        return;
      }
      setShown(plan[step]);
      timer = window.setTimeout(() => run(step + 1), delays[step]);
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        setShown(0);
        timer = window.setTimeout(() => run(0), lineMs * scale);
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      cancelled = true;
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, [lines]);

  const typing = shown !== null;
  let left = typing ? shown : total;
  return (
    <div className={className ? `type-once ${className}` : "type-once"} data-typing={typing ? "true" : undefined}>
      <pre ref={ref} aria-hidden={typing ? true : undefined}>
        <code>
          {lines.map((l, i) => {
            const take = Math.max(0, Math.min(l.text.length, left));
            left -= take;
            return (
              <span key={i} className={l.className ? `tl ${l.className}` : "tl"}>
                {l.prompt ? <span className={take > 0 || !typing ? "tl-prompt" : "tl-prompt tl-rest"}>{l.prompt}</span> : null}
                {l.text.slice(0, take)}
                {take < l.text.length ? <span className="tl-rest">{l.text.slice(take)}</span> : null}
                {"\n"}
              </span>
            );
          })}
        </code>
      </pre>
      {typing ? <p className="sr-only">{lines.map((l) => (l.prompt ?? "") + l.text).join("\n")}</p> : null}
    </div>
  );
}
