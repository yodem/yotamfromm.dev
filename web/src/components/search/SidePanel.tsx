// One part of the site as a panel: its seat at the desk, its name and count, then its results or topics.
import type { ReactNode } from "react";
import { SEATS } from "@/components/scene/seats";
import type { Mode } from "@/lib/search/engine";

export interface Part {
  mode: Mode;
  name: string;
  /** Set when the name is in another language than the page. */
  lang?: "he" | "en";
}

export const nameAttrs = (p: Part) => (p.lang ? { lang: p.lang, dir: p.lang === "he" ? ("rtl" as const) : ("ltr" as const) } : {});

export default function SidePanel({ part, count, empty, children }: { part: Part; count?: string; empty?: boolean; children: ReactNode }) {
  const id = `side-${part.mode}`;
  const seat = SEATS[part.mode];
  return (
    <section className="side" data-mode={part.mode} data-empty={empty ? "" : undefined} id={id} aria-labelledby={`${id}-t`} tabIndex={-1}>
      <header className="side-head" data-seat={part.mode}>
        <img className="side-pic" src={seat.src} alt="" width={seat.width} height={seat.height} />
        <div className="side-name">
          <h2 id={`${id}-t`} {...nameAttrs(part)}>
            {part.name}
          </h2>
          {count ? <p>{count}</p> : null}
        </div>
      </header>
      <div className="side-body">{children}</div>
    </section>
  );
}
