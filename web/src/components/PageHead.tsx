import type { ReactNode } from "react";

// The head of a list or inner page: one h1, an optional lead line, optional extras.
export default function PageHead({ title, lead, children, dir }: { title: ReactNode; lead?: ReactNode; children?: ReactNode; dir?: "auto" | "ltr" | "rtl" }) {
  return (
    <header className="page-head">
      <h1 className="page-title" dir={dir}>{title}</h1>
      {lead ? <p className="lead" dir={dir}>{lead}</p> : null}
      {children}
    </header>
  );
}
