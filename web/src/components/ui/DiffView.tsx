import SampleTag from "./SampleTag";
import type { Provenance } from "./transcript";

export interface DiffRow {
  kind: "ctx" | "add" | "del";
  text: string;
  /** Line number in the new file (ctx, add) or the old one (del). */
  line?: number;
}

/**
 * A unified diff as a visual: each row carries a +/− sign and a hidden word (נוסף / נמחק) as well as its colour.
 * Row text is dir="auto", so Hebrew lines read right to left inside the LTR panel. `file` is the header path.
 * `labels` names the rows for assistive tech in the page's language.
 */
export default function DiffView({
  file,
  rows,
  labels,
  caption,
  className,
  ...provenance
}: {
  file: string;
  rows: DiffRow[];
  labels: { add: string; del: string };
  caption?: string;
  className?: string;
} & Provenance) {
  return (
    <figure className={className ? `diff ${className}` : "diff"}>
      <div className="diff-head">
        <span className="diff-file" dir="ltr" lang="en">
          {file}
        </span>
        {provenance.sample ? <SampleTag /> : null}
      </div>
      <ol className="diff-rows" dir="ltr">
        {rows.map((r, i) => (
          <li key={i} className={`diff-row diff-${r.kind}`}>
            <span className="diff-num" aria-hidden="true">
              {r.line ?? ""}
            </span>
            <span className="diff-sign" aria-hidden="true">
              {r.kind === "add" ? "+" : r.kind === "del" ? "−" : " "}
            </span>
            {r.kind !== "ctx" ? <span className="sr-only">{r.kind === "add" ? labels.add : labels.del}: </span> : null}
            <span className="diff-text" dir="auto">
              {r.text}
            </span>
          </li>
        ))}
      </ol>
      {caption || provenance.source ? (
        <figcaption className="diff-caption">
          {caption}
          {caption && provenance.source ? " " : null}
          {provenance.source ? <span dir="auto">{provenance.source}</span> : null}
        </figcaption>
      ) : null}
    </figure>
  );
}
