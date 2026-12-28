"use client";

import { useEffect, useRef } from "react";

/**
 * The home story's one piece of script (HomeStory.tsx): it marks the chapter that crosses the middle of the screen as the
 * current one. An IntersectionObserver whose root is a line across the middle of the viewport reports each chapter as it
 * crosses that line; the section's data-active, the sticky character's pose, the rail's scene and the position
 * indicator follow (data-current / data-done; home.css draws them). Nothing here listens to the wheel or cancels a scroll,
 * and nothing moves: the text's fade and rise are CSS scroll-driven animations. Without script the first chapter stays
 * marked, and every chapter is whole.
 */
export default function StoryScroll({ label, first, children }: { label: string; first: string; children: React.ReactNode }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const chapters = [...el.querySelectorAll<HTMLElement>("[data-chapter]")];
    const order = chapters.map((c) => c.dataset.chapter ?? "");
    const mark = (mode: string) => {
      if (el.dataset.active === mode) return;
      el.dataset.active = mode;
      const at = order.indexOf(mode);
      el.querySelectorAll<HTMLElement>("[data-pose]").forEach((p) => p.toggleAttribute("data-current", p.dataset.pose === mode));
      el.querySelectorAll<HTMLElement>("[data-step]").forEach((s) => {
        const i = order.indexOf(s.dataset.step ?? "");
        s.toggleAttribute("data-current", i === at);
        s.toggleAttribute("data-done", i < at);
      });
      // the rail and the indicator take the current chapter's scene colours
      el.querySelectorAll<HTMLElement>(".home-story-rail, .home-story-dots-pill").forEach((r) => (r.dataset.mode = mode));
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) mark((e.target as HTMLElement).dataset.chapter ?? first);
      },
      // a band across the middle tenth of the viewport (a zero-height line can miss at some aspect ratios); percentages
      // follow the viewport, so a resize or rotation needs no new observer
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 },
    );
    chapters.forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [first]);

  return (
    <section ref={root} className="home-story" id="home-story" data-home-section="story" data-active={first} aria-label={label}>
      {children}
    </section>
  );
}
