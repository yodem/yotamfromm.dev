import type { ReactNode } from "react";
import Band from "./Band";

// The head of a Philosopher index (articles, a series, a category): a shorter rose band with the one h1 and an
// optional lead line under it. No kicker above the title.
export default function ListHead({ title, lead }: { title: ReactNode; lead?: ReactNode }) {
  return (
    <Band as="header" className="ph-listhead">
      <h1>{title}</h1>
      {lead ? <p className="ph-listhead-lead">{lead}</p> : null}
    </Band>
  );
}
