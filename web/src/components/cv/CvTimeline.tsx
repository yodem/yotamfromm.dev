"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { TlEntry, TlKind } from "./timeline";

// The CV as an interactive vertical life timeline (r7 C3). Everything a reader needs is in the server HTML: without
// JS all entries are open and in order; once hydrated, only the current roles stay open. Filters, the scroll
// progress along the spine and the alternating sides are enhancements. Motion is transform only.
export type TimelineLabels = {
  filterLabel: string;
  all: string;
  kinds: Record<TlKind, string>;
  current: string;
  expand: string;
  collapse: string;
  related: string;
  undated: string;
  count: string; // "{n}" placeholder
  empty: string;
};

const PATHS: Record<TlKind, ReactNode> = {
  work: <path d="M3 8h18v11H3zM9 8V5h6v3M3 13h18" />,
  army: <path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z" />,
  education: <path d="M2 9l10-5 10 5-10 5zM6 11.5V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.5" />,
  community: <path d="M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z" />,
  award: <path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.5 6.8 19.2l1-5.9L3.5 9.2l5.9-.8z" />,
};
function KindIcon({ kind }: { kind: TlKind }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {PATHS[kind]}
    </svg>
  );
}

export default function CvTimeline({ entries, labels }: { entries: TlEntry[]; labels: TimelineLabels }) {
  const [ready, setReady] = useState(false);
  const [filter, setFilter] = useState<TlKind | "all">("all");
  const [open, setOpen] = useState<Set<string>>(() => new Set(entries.map((e) => e.id)));
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    setReady(true);
    setOpen(new Set(entries.filter((e) => e.current).map((e) => e.id)));
  }, [entries]);

  // scroll progress: one CSS variable on the list, read by a scaled pseudo-element (transform only)
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const p = (window.innerHeight * 0.55 - r.top) / Math.max(r.height, 1);
      el.style.setProperty("--cv-progress", String(Math.min(1, Math.max(0, p))));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const kinds = useMemo(() => (Object.keys(labels.kinds) as TlKind[]).filter((k) => entries.some((e) => e.kind === k)), [entries, labels.kinds]);
  const shown = entries.filter((e) => filter === "all" || e.kind === filter);

  // group consecutive entries by year marker; the side alternates over what is visible
  const groups: Array<{ year: string | null; items: Array<{ e: TlEntry; side: "a" | "b" }> }> = [];
  shown.forEach((e, i) => {
    let g = groups[groups.length - 1];
    if (!g || g.year !== e.year) {
      g = { year: e.year, items: [] };
      groups.push(g);
    }
    g.items.push({ e, side: i % 2 === 0 ? "a" : "b" });
  });

  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="cv-tl-wrap">
      <div className="cv-tl-filters" data-pending={ready ? undefined : "true"} role="group" aria-label={labels.filterLabel}>
        {(["all", ...kinds] as Array<TlKind | "all">).map((k) => (
          <button key={k} type="button" className="cv-chip" aria-pressed={filter === k} onClick={() => setFilter(k)}>
            {k !== "all" ? <KindIcon kind={k} /> : null}
            {k === "all" ? labels.all : labels.kinds[k]}
          </button>
        ))}
        <span className="cv-tl-count" role="status">{labels.count.replace("{n}", String(shown.length))}</span>
      </div>
      {shown.length === 0 ? <p className="cv-text">{labels.empty}</p> : null}
      <ol className="cv-tl" ref={listRef}>
        {groups.map((g) => (
          <li className="cv-tl-group" key={g.year ?? "undated"}>
            <h3 className="cv-tl-year"><span>{g.year ?? labels.undated}</span></h3>
            <ol className="cv-tl-items">
              {g.items.map(({ e, side }) => {
                const isOpen = open.has(e.id);
                const panel = `cv-tl-${e.id}-panel`;
                return (
                  <li key={e.id} id={`cv-${e.id}`} className="cv-tl-item reveal" data-kind={e.kind} data-side={side} data-current={e.current ? "true" : undefined}>
                    <span className="cv-tl-node" aria-hidden="true"><KindIcon kind={e.kind} /></span>
                    <article className="cv-tl-card">
                      <p className="cv-tl-meta">
                        <span className="cv-tl-kind">{labels.kinds[e.kind]}</span>
                        <span className="cv-tl-dates">{e.dates}</span>
                        {e.current ? <span className="cv-tl-now">{labels.current}</span> : null}
                        {e.tags.map((tag) => <span className="cv-tl-tag" key={tag}>{tag}</span>)}
                      </p>
                      <h4 className="cv-tl-role">{e.role}</h4>
                      <p className="cv-tl-org">{e.org}</p>
                      <p className="cv-tl-blurb">{e.blurb}</p>
                      {e.details.length || e.links.length ? (
                        <>
                          <button type="button" className="cv-tl-toggle" aria-expanded={isOpen} aria-controls={panel} onClick={() => toggle(e.id)} data-pending={ready ? undefined : "true"}>
                            {isOpen ? labels.collapse : labels.expand}
                            <span className="visually-hidden"> {e.role}</span>
                          </button>
                          <div id={panel} className="cv-tl-panel" hidden={!isOpen}>
                            {e.details.length ? (
                              <ul className="cv-tl-details">
                                {e.details.map((t) => <li key={t}>{t}</li>)}
                              </ul>
                            ) : null}
                            {e.links.length ? (
                              <p className="cv-tl-links">
                                <span>{labels.related}</span>
                                {e.links.map((l) => <a key={l.href} href={l.href} {...(l.external ? { rel: "noopener noreferrer" } : {})}>{l.label}</a>)}
                              </p>
                            ) : null}
                          </div>
                        </>
                      ) : null}
                    </article>
                  </li>
                );
              })}
            </ol>
          </li>
        ))}
      </ol>
    </div>
  );
}
