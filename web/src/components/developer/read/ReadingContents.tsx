"use client";

// The contents of a developer page (r12 B), in two forms over the same chapters:
// - "card": the sidebar card on wide screens. A count ("Section 3 of 10"), a bar for how far through the article you are,
//   previous and next section links, and the list with the current section marked (aria-current="location", a tinted
//   row and a filled dot: never colour alone). Sections already passed get a filled dot on the rail.
// - "bar": on a phone, a sticky "Contents" bar (a <details>, so it opens without JavaScript) with the same count, the
//   current section's name and the progress line; it opens to the same list and closes when a section is chosen.
// The server HTML is complete (every link works); the marking and the bar are progressive. The current section is the
// last one whose heading has passed the upper third of the viewport.
import { useEffect, useRef, useState } from "react";
import { READ } from "./copy";
import type { DevChapter } from "./shape";

function useReading(chapters: DevChapter[], articleId: string) {
  const [current, setCurrent] = useState(-1);
  const fills = useRef(new Set<HTMLElement>());
  useEffect(() => {
    const heads = chapters.map((c) => document.getElementById(c.id)).filter((h): h is HTMLElement => !!h);
    const article = document.getElementById(articleId);
    let frame = 0;
    const measure = () => {
      frame = 0;
      const vh = window.innerHeight;
      const atEnd = vh + window.scrollY >= document.documentElement.scrollHeight - 2;
      const line = atEnd ? vh : vh / 3;
      let idx = -1;
      heads.forEach((h, i) => {
        if (h.getBoundingClientRect().top <= line) idx = i;
      });
      setCurrent(idx);
      if (article) {
        const r = article.getBoundingClientRect();
        const span = Math.max(1, r.height - vh * 0.5);
        const p = Math.min(1, Math.max(0, (vh * 0.5 - r.top) / span));
        // transform only (DESIGN.md motion); set on the element, so no inline style is rendered on the server
        fills.current.forEach((el) => (el.style.transform = `scaleX(${p.toFixed(4)})`));
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("hashchange", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("hashchange", onScroll);
    };
  }, [chapters, articleId]);
  const fillRef = (el: HTMLElement | null) => {
    if (el) fills.current.add(el);
  };
  return { current, fillRef };
}

const CHEVRON_UP = "M6 15l6-6 6 6";
const CHEVRON_DOWN = "M6 9l6 6 6-6";
function Chevron({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function List({ chapters, current, onPick }: { chapters: DevChapter[]; current: number; onPick?: () => void }) {
  return (
    <ol className="dr-toc-list">
      {chapters.map((c, i) => (
        <li key={c.id} className="dr-toc-item" data-state={i < current ? "done" : i === current ? "current" : undefined}>
          <a href={`#${c.id}`} aria-current={i === current ? "location" : undefined} onClick={onPick}>
            {c.text}
          </a>
          {c.children.length ? (
            <ol className="dr-toc-sub">
              {c.children.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} onClick={onPick}>
                    {s.text}
                  </a>
                </li>
              ))}
            </ol>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

function Steps({ chapters, current, onPick }: { chapters: DevChapter[]; current: number; onPick?: () => void }) {
  const prev = current > 0 ? chapters[current - 1] : undefined;
  const next = current < chapters.length - 1 ? chapters[current + 1] : undefined;
  return (
    <div className="dr-steps">
      {prev ? (
        <a className="dr-step" href={`#${prev.id}`} aria-label={READ.previousSection(prev.text)} onClick={onPick}>
          <Chevron d={CHEVRON_UP} />
          {READ.previous}
        </a>
      ) : (
        <span className="dr-step" data-off="true" aria-hidden="true">
          <Chevron d={CHEVRON_UP} />
          {READ.previous}
        </span>
      )}
      {next ? (
        <a className="dr-step" href={`#${next.id}`} aria-label={READ.nextSection(next.text)} onClick={onPick}>
          {READ.next}
          <Chevron d={CHEVRON_DOWN} />
        </a>
      ) : (
        <span className="dr-step" data-off="true" aria-hidden="true">
          {READ.next}
          <Chevron d={CHEVRON_DOWN} />
        </span>
      )}
    </div>
  );
}

const count = (current: number, n: number) => (current >= 0 ? READ.sectionOf(current + 1, n) : READ.sections(n));

export default function ReadingContents({ chapters, articleId, variant }: { chapters: DevChapter[]; articleId: string; variant: "card" | "bar" }) {
  const { current, fillRef } = useReading(chapters, articleId);
  const details = useRef<HTMLDetailsElement>(null);

  if (variant === "bar") {
    const close = () => {
      if (details.current) details.current.open = false;
    };
    return (
      <nav className="dr-bar" aria-label={READ.contents}>
        <details ref={details}>
          <summary>
            <span className="dr-bar-title">{READ.contents}</span>
            <span className="dr-bar-count">{count(current, chapters.length)}</span>
            <span className="dr-bar-now" aria-hidden="true">
              {current >= 0 ? chapters[current].text : ""}
            </span>
            <span className="dr-bar-chev" aria-hidden="true">
              <Chevron d={CHEVRON_DOWN} />
            </span>
          </summary>
          <div className="dr-bar-panel">
            <Steps chapters={chapters} current={current} onPick={close} />
            <List chapters={chapters} current={current} onPick={close} />
          </div>
        </details>
        <span className="dr-progress" aria-hidden="true">
          <span className="dr-progress-fill" ref={fillRef} />
        </span>
      </nav>
    );
  }

  return (
    <nav className="read-contents dr-toc" aria-labelledby="dr-toc-h">
      <div className="dr-toc-head">
        <h2 id="dr-toc-h" className="dr-card-title">
          {READ.contents}
        </h2>
        <span className="dr-toc-count">{count(current, chapters.length)}</span>
      </div>
      <span className="dr-progress" aria-hidden="true">
        <span className="dr-progress-fill" ref={fillRef} />
      </span>
      <Steps chapters={chapters} current={current} />
      <List chapters={chapters} current={current} />
    </nav>
  );
}
