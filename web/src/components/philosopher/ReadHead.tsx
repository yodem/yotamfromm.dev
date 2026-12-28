import type { ReactNode } from "react";
import "@/styles/reading.css";

// The head of a shared Read page in the home scene (about, privacy, contact, search, tags): the one h1 in the
// display face, an optional lead, and a binding thread under them. No band: the home scene is the daf's paper.
export default function ReadHead({ title, lead, children }: { title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header className="read-pagehead">
      <h1>{title}</h1>
      {lead ? <p className="read-pagehead-lead">{lead}</p> : null}
      {children}
    </header>
  );
}
