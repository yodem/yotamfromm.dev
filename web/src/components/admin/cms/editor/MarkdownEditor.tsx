"use client";
// The body editor: a right-to-left Markdown textarea with a formatting toolbar (chapter = ##, sub-heading = ###,
// bold, italic, link, quote, lists; Ctrl/Cmd+B and +I), the chapter outline (jump to a heading), and a live preview
// rendered by the server with the site's own Markdown pipeline (/api/admin/entries/preview/, sanitised like the
// public page). No new dependencies.
import { useEffect, useRef, useState } from "react";
import { EDITOR_COPY as T } from "@/lib/cms/editor/copy";
import { outlineOf, wordCount } from "@/lib/cms/editor/fields";

type Wrap = { kind: "wrap"; before: string; after: string; placeholder: string } | { kind: "line"; prefix: string };

const ACTIONS: { key: string; label: string; text: string; action: Wrap }[] = [
  { key: "h2", label: T.md.chapterInsert, text: T.md.chapter, action: { kind: "line", prefix: "## " } },
  { key: "h3", label: T.md.subheading, text: T.md.subheading, action: { kind: "line", prefix: "### " } },
  { key: "b", label: T.md.bold, text: T.md.bold, action: { kind: "wrap", before: "**", after: "**", placeholder: T.md.bold } },
  { key: "i", label: T.md.italic, text: T.md.italic, action: { kind: "wrap", before: "_", after: "_", placeholder: T.md.italic } },
  { key: "a", label: T.md.link, text: T.md.link, action: { kind: "wrap", before: "[", after: "](https://)", placeholder: T.md.linkText } },
  { key: "q", label: T.md.quote, text: T.md.quote, action: { kind: "line", prefix: "> " } },
  { key: "ul", label: T.md.list, text: T.md.list, action: { kind: "line", prefix: "- " } },
  { key: "ol", label: T.md.numbered, text: T.md.numbered, action: { kind: "line", prefix: "1. " } },
];

/** Apply one toolbar action to the text and selection; returns the new text and selection. Pure. */
export function applyAction(text: string, start: number, end: number, a: Wrap): { text: string; start: number; end: number } {
  if (a.kind === "wrap") {
    const sel = text.slice(start, end) || a.placeholder;
    const next = text.slice(0, start) + a.before + sel + a.after + text.slice(end);
    return { text: next, start: start + a.before.length, end: start + a.before.length + sel.length };
  }
  const lineStart = text.lastIndexOf("\n", start - 1) + 1;
  const lineEndIdx = text.indexOf("\n", end);
  const lineEnd = lineEndIdx === -1 ? text.length : lineEndIdx;
  const block = text.slice(lineStart, lineEnd);
  const strip = (l: string) => l.replace(/^(#{1,6}\s+|>\s+|-\s+|\d+\.\s+)/, "");
  const lines = block.split("\n").map((l) => (l.startsWith(a.prefix) ? strip(l) : a.prefix + strip(l)));
  const out = lines.join("\n");
  return { text: text.slice(0, lineStart) + out + text.slice(lineEnd), start: lineStart, end: lineStart + out.length };
}

export default function MarkdownEditor({
  id,
  value,
  onChange,
  onBlur,
  csrf,
  describedBy,
  invalid,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  onBlur: () => void;
  csrf: string;
  describedBy?: string;
  invalid?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [html, setHtml] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState(false);

  // Live preview, debounced; a newer request cancels the older one.
  useEffect(() => {
    const ctrl = new AbortController();
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch("/api/admin/entries/preview/", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ csrf, body: value }),
          signal: ctrl.signal,
        });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { html?: string };
        setHtml(data.html ?? "");
        setPreviewError(false);
      } catch (e) {
        if (!ctrl.signal.aborted) setPreviewError(true);
        void e;
      }
    }, 400);
    return () => {
      ctrl.abort();
      window.clearTimeout(t);
    };
  }, [value, csrf]);

  const run = (a: Wrap) => {
    const el = ref.current;
    if (!el) return;
    const r = applyAction(value, el.selectionStart, el.selectionEnd, a);
    onChange(r.text);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(r.start, r.end);
    });
  };

  const goToLine = (line: number) => {
    const el = ref.current;
    if (!el) return;
    const offset = value.split("\n").slice(0, line).reduce((n, l) => n + l.length + 1, 0);
    el.focus();
    el.setSelectionRange(offset, offset);
    const lh = parseFloat(getComputedStyle(el).lineHeight) || 24;
    el.scrollTop = Math.max(0, line * lh - el.clientHeight / 3);
  };

  const outline = outlineOf(value);
  const words = wordCount(value);

  return (
    <div className="cms-md">
      <div role="toolbar" aria-label={T.md.toolbar} aria-controls={id} className="cms-md-toolbar">
        {ACTIONS.map((a) => (
          <button key={a.key} type="button" aria-label={a.label} onClick={() => run(a.action)}>
            {a.text}
          </button>
        ))}
      </div>
      <div className="cms-md-panes">
        <textarea
          id={id}
          ref={ref}
          dir="rtl"
          lang="he"
          value={value}
          spellCheck
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          onKeyDown={(e) => {
            if (!(e.ctrlKey || e.metaKey)) return;
            const k = e.key.toLowerCase();
            const a = k === "b" ? ACTIONS[2] : k === "i" ? ACTIONS[3] : k === "k" ? ACTIONS[4] : undefined;
            if (a) {
              e.preventDefault();
              run(a.action);
            }
          }}
        />
        <section className="cms-md-preview" aria-labelledby={`${id}-preview`} lang="he" dir="rtl" data-testid="cms-preview">
          <h2 id={`${id}-preview`}>{T.md.previewTitle}</h2>
          {previewError ? <p className="cms-hint">{T.md.previewFailed}</p> : null}
          {html === null ? (
            <p className="cms-hint">{T.md.previewEmpty}</p>
          ) : (
            <div className="cms-md-prose" dangerouslySetInnerHTML={{ __html: html }} />
          )}
        </section>
      </div>
      <div className="cms-md-meta">
        <nav className="cms-outline" aria-label={T.md.outline}>
          <h3 className="cms-label">{T.md.outline}</h3>
          {outline.length ? (
            <ol>
              {outline.map((h) => (
                <li key={`${h.line}-${h.text}`} data-level={h.level}>
                  <button type="button" aria-label={T.md.goTo(h.text)} onClick={() => goToLine(h.line)}>
                    <bdi>{h.text}</bdi>
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <p className="cms-hint">{T.md.outlineEmpty}</p>
          )}
        </nav>
        <p className="cms-hint">{T.md.words(words)}</p>
      </div>
    </div>
  );
}
