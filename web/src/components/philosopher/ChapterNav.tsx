"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Chapter } from "./body";

// The chapter contents of a post or article (P4): the body's own chapters with anchors, each with its reading time,
// subsections under it, and the chapter you are reading marked (aria-current="location", plus a binding-red rule
// and weight in CSS, so it is never colour alone). Server HTML is complete without JS; the marking is progressive.
// The current chapter is the last one whose heading has passed the upper third of the viewport.
// `children` (r10) sit under the list in the same column: the "לשימוש עם הסוכן שלך" block.
// `fold` (the philosopher article): the title and the list sit in a native <details>, closed by default and folded into
// one summary line (title + `count`) under 64rem; from 64rem it is open and the summary is only the heading (reader.css;
// the effect below opens it for browsers without ::details-content, and folds it again when the width drops back under
// 64rem unless the reader opened it there). Works without JS: the summary toggles natively.
export default function ChapterNav({ chapters, title, times, children, fold, count }: { chapters: Chapter[]; title: string; times: string[]; children?: ReactNode; fold?: boolean; count?: string }) {
  const [current, setCurrent] = useState<string | undefined>(undefined);
  const details = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (!fold || !details.current || typeof window.matchMedia !== "function") return;
    const el = details.current;
    const mq = window.matchMedia("(min-width: 64rem)");
    const summary = el.querySelector("summary");
    // a reader who opened it on purpose while narrow keeps it open across a resize; anything else folds again
    let chosen = false;
    const onClick = () => { if (!mq.matches) chosen = !el.open; };
    const sync = () => { el.open = mq.matches || chosen; };
    sync();
    summary?.addEventListener("click", onClick);
    mq.addEventListener("change", sync);
    return () => {
      summary?.removeEventListener("click", onClick);
      mq.removeEventListener("change", sync);
    };
  }, [fold]);

  useEffect(() => {
    const heads = chapters.map((c) => document.getElementById(c.id)).filter((h): h is HTMLElement => !!h);
    if (!heads.length || typeof IntersectionObserver === "undefined") return;
    const pick = () => {
      // at the end of the page the last chapters cannot reach the upper third: take the last one on screen
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const line = atEnd ? window.innerHeight : window.innerHeight / 3;
      let id: string | undefined;
      for (const h of heads) if (h.getBoundingClientRect().top <= line) id = h.id;
      setCurrent(id);
    };
    // the observer fires whenever a heading crosses the upper third, which is exactly when the answer can change
    const io = new IntersectionObserver(pick, { rootMargin: "0px 0px -66% 0px", threshold: [0, 1] });
    heads.forEach((h) => io.observe(h));
    window.addEventListener("hashchange", pick);
    pick();
    return () => {
      io.disconnect();
      window.removeEventListener("hashchange", pick);
    };
  }, [chapters]);

  const heading = (
    <h2 className="read-margin-title" id="read-contents-h">
      {title}
    </h2>
  );
  const list = (
    <ol className="ph-chapter-list">
      {chapters.map((c, i) => (
        <li key={c.id} className="ph-chapter">
          <a href={`#${c.id}`} aria-current={current === c.id ? "location" : undefined}>
            <span className="ph-chapter-name">{c.text}</span>
            <span className="ph-chapter-time">{times[i]}</span>
          </a>
          {c.children.length ? (
            <ol className="ph-subchapters">
              {c.children.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`}>{s.text}</a>
                </li>
              ))}
            </ol>
          ) : null}
        </li>
      ))}
    </ol>
  );
  return (
    <nav className={`read-contents ph-chapters${fold ? " ph-fold" : ""}`} aria-labelledby="read-contents-h">
      {fold ? (
        <details ref={details} className="ph-fold-details">
          <summary className="ph-fold-summary">
            {heading}
            {count ? <span className="ph-fold-count">{count}</span> : null}
          </summary>
          {list}
        </details>
      ) : (
        <>
          {heading}
          {list}
        </>
      )}
      {children}
    </nav>
  );
}
