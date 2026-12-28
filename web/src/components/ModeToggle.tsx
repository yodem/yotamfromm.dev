"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { counterpart, modeOfPath, MODES, type Mode } from "@/lib/modes";

// R-UX-17: the header holds exactly one nav landmark (the sections), so this is a labelled group, not a landmark.
// Three real links, one per mode, each to the same kind of page in that mode (counterpart()) or to its home.
// The current mode is marked with aria-current="true" (a set, not the page) and sits on the thumb.
// Animation: links are plain <a>, because another mode is another root layout (a document navigation). The
// current segment's thumb carries view-transition-name "mode-thumb" (motion.css), so the cross-document View
// Transition slides it from the old segment to the new one (250ms). On press, the pressed segment takes the
// thumb at once (a 150ms fade), so the toggle answers before the next page arrives.
// Each segment has a dot and a thumb in its own mode's colour: they alone carry data-mode, so only they are re-themed (the
// pressed segment's thumb is already the target mode's colour before the next page arrives).
// r8 G1 / R-UX-17: all three names are always shown in full (the r2 collapsed dot-and-initial form read as truncated text).

// r14 (reader): `hebrew` lists the modes whose name is Hebrew inside an English page: they carry lang="he" dir="rtl".
export default function ModeToggle({ labels, group, hebrew = [] }: { labels: Record<Mode, string>; group: string; hebrew?: Mode[] }) {
  const pathname = usePathname() ?? "/";
  const current = modeOfPath(pathname);
  const [pending, setPending] = useState<Mode | null>(null);
  useEffect(() => {
    // Back/forward cache restores this page as it was when left: drop the pressed state.
    const reset = (e: PageTransitionEvent) => e.persisted && setPending(null);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);
  return (
    <div className="mode-toggle" role="group" aria-label={group}>
      <ul data-pending={pending ?? undefined} data-current={current ?? undefined}>
        {MODES.map((m) => {
          return (
            <li key={m}>
              <a
                href={counterpart(pathname, m)}
                aria-current={m === current ? "true" : undefined}
                data-target={m}
                data-pressed={m === pending ? "true" : undefined}
                onClick={(e) => {
                  if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && m !== current) setPending(m);
                }}
              >
                <span className="mode-thumb" data-mode={m} aria-hidden="true" />
                <span className="mode-dot" data-mode={m} aria-hidden="true" />
                <span className="mode-name" {...(hebrew.includes(m) ? { lang: "he", dir: "rtl" } : {})}>
                  {labels[m]}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
