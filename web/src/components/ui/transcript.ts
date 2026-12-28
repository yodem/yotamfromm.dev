// A recorded terminal transcript, as data. Kinds map to colours in ui.css (and the prompt glyph for "cmd"), never to
// meaning alone: every "ok" line also says so in words.
export type TranscriptKind = "cmd" | "out" | "agent" | "ok" | "warn" | "add" | "del" | "note";

export interface TranscriptLine {
  kind: TranscriptKind;
  text: string;
}

/**
 * Honesty is part of the type. A transcript is either a real recorded run (`source`: where it came from, e.g.
 * "academic-writer, verify-citation, 2026-10-12") or a sample, which always renders the "דוגמה" tag.
 */
export type Provenance = { sample: true; source?: never } | { sample?: false; source: string };

export const PROMPT = "$ ";
