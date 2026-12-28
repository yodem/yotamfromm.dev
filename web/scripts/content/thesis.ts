// Thesis gate of the /content pipeline. The thesis is Yotam's own sentence, captured verbatim by
// /content thesis into content-runs/<slug>/thesis.md. The draft must state it unchanged: only line wrapping and
// surrounding whitespace may differ. No model may paraphrase, "improve" or translate it.

const squash = (s: string): string => s.normalize("NFC").replace(/\s+/g, " ").trim();

export interface ThesisCheck {
  ok: boolean;
  reason?: "no-thesis" | "not-in-draft";
}

export function checkThesisVerbatim(captured: string, draft: string): ThesisCheck {
  const t = squash(captured);
  if (!t) return { ok: false, reason: "no-thesis" };
  return squash(draft).includes(t) ? { ok: true } : { ok: false, reason: "not-in-draft" };
}

/** The thesis text inside content-runs/<slug>/thesis.md: everything between the two marker lines. */
export function thesisFromFile(md: string): string {
  const m = md.match(/<!-- thesis:start -->\n([\s\S]*?)\n<!-- thesis:end -->/);
  return m ? m[1].trim() : "";
}
