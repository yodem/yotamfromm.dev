import TypeOnce from "@/components/motion/TypeOnce";
import SampleTag from "./SampleTag";
import { PROMPT, type Provenance, type TranscriptLine } from "./transcript";

/**
 * A recorded transcript panel: a dark island in both themes (--term-*), Latin in a dir="ltr" island, mono only
 * here. `typed` makes it the surface's signature moment (TypeOnce: types once, full text present without JS).
 * `title` is the window title (a real command or path); `caption` is the visible Hebrew line under it.
 * A sample shows the "דוגמה" tag in the bar; a real run shows its source in the caption.
 */
export default function Terminal({
  title,
  lines,
  caption,
  typed = false,
  className,
  ...provenance
}: { title: string; lines: TranscriptLine[]; caption?: string; typed?: boolean; className?: string } & Provenance) {
  const rendered = lines.map((l) => ({
    text: l.text,
    prompt: l.kind === "cmd" ? PROMPT : undefined,
    className: `tl-${l.kind}`,
    typed: l.kind === "cmd",
  }));
  return (
    <figure className={className ? `terminal ${className}` : "terminal"}>
      <div className="terminal-bar">
        <span className="terminal-dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span className="terminal-title" dir="ltr" lang="en">
          {title}
        </span>
        {provenance.sample ? <SampleTag /> : null}
      </div>
      <div className="terminal-body" dir="ltr" lang="en">
        {typed ? (
          <TypeOnce lines={rendered} />
        ) : (
          <pre>
            <code>
              {rendered.map((l, i) => (
                <span key={i} className={`tl ${l.className}`}>
                  {l.prompt ? <span className="tl-prompt">{l.prompt}</span> : null}
                  {l.text}
                  {"\n"}
                </span>
              ))}
            </code>
          </pre>
        )}
      </div>
      {caption || provenance.source ? (
        <figcaption className="terminal-caption">
          {caption}
          {caption && provenance.source ? " " : null}
          {provenance.source ? (
            <span className="terminal-source" dir="auto">
              {provenance.source}
            </span>
          ) : null}
        </figcaption>
      ) : null}
    </figure>
  );
}
