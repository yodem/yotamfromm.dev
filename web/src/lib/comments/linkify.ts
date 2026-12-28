export type Segment = { type: "text"; value: string } | { type: "link"; href: string; label: string };

const ALLOWED = new Set(["http:", "https:", "mailto:"]);

/** The normalized href when its scheme is http, https or mailto; otherwise null. */
export function safeHref(raw: string): string | null {
  if (raw.startsWith("//")) return null;
  try {
    const u = new URL(raw);
    if (!ALLOWED.has(u.protocol)) return null;
    return u.protocol === "mailto:" ? raw : u.href;
  } catch {
    return null;
  }
}

const LINK = /(?:https?:\/\/|mailto:)[^\s<>]+/gi;
const TRAILING = /[.,;:!?)\]}'"]+$/;

/** Splits plain text into text and link segments. Render segments as JSX text; never as HTML. */
export function linkify(text: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    const start = m.index ?? 0;
    const label = m[0].replace(TRAILING, "");
    const href = safeHref(label);
    if (!href) continue;
    if (start > last) out.push({ type: "text", value: text.slice(last, start) });
    out.push({ type: "link", href, label });
    last = start + label.length;
  }
  if (last < text.length) out.push({ type: "text", value: text.slice(last) });
  return out;
}
