import { partOf } from "./copy";

// A part's place in its series: only its ordinal, taken from the data (series.order), never "n of m" (R-AP-28).
export default function PartMark({ n, className }: { n: number; className?: string }) {
  return <span className={className ? `bt-part ${className}` : "bt-part"}>{partOf(n)}</span>;
}
