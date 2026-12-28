"use client";

// The client half of <GuideHint/> (r6 G21): the dismissible hint. Its labels come from the server wrapper
// (Guide.tsx, messages/he.json "guide"), so he.json is never bundled for the browser.
import { usePathname } from "next/navigation";
import { useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { CHARACTER, type CharacterPose } from "./character-manifest";
import { guideModeOfPath, hintPose, type GuideMode } from "./characters";
import { closeHint, isHintClosed, subscribeHints } from "./guideState";

/** The hint's accessible name and the close button's name. */
export interface HintLabels {
  noteLabel: string;
  close: string;
}

export interface GuideLink {
  href: string;
  label: string;
}

const HIDDEN = () => true;

export function GuideHintClient({
  id,
  place,
  text,
  links,
  className,
  labels,
  mode,
}: {
  labels: HintLabels;
  /** the character's mode; omitted = from the page's path */
  mode?: GuideMode;
  /** a short slug, unique per hint (e.g. "developer-home"); the close is remembered under it */
  id: string;
  /** where the hint sits: "home", "mode-home", "index", "article-end" (styling hook, data-place) */
  place: string;
  text: ReactNode;
  /** optional next steps (the article-end nudge: next piece, subscribe) */
  links?: GuideLink[];
  className?: string;
}) {
  const stored = useSyncExternalStore(subscribeHints, () => isHintClosed(id), HIDDEN);
  const [closedNow, setClosedNow] = useState(false);
  const slot = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const pose = hintPose(mode ?? guideModeOfPath(pathname));

  const close = () => {
    const hadFocus = slot.current?.contains(document.activeElement) ?? false;
    setClosedNow(true);
    closeHint(id);
    // keep keyboard users in place: focus the (now empty) slot instead of dropping focus to <body>
    if (hadFocus) slot.current?.focus();
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      close();
    }
  };

  const shown = !stored && !closedNow;
  return (
    <div ref={slot} className={["guide-hint-slot", className].filter(Boolean).join(" ")} data-place={place} tabIndex={-1}>
      {shown ? <HintNote id={id} pose={pose} text={text} links={links} labels={labels} onClose={close} onKeyDown={onKeyDown} /> : null}
    </div>
  );
}

/** The shown hint itself (exported for the markup test; pages use <GuideHint/>). */
export function HintNote({
  id,
  pose,
  text,
  links,
  labels,
  onClose,
  onKeyDown,
}: {
  labels: HintLabels;
  id: string;
  /** the hint portrait (characters.ts hintPose) */
  pose: CharacterPose;
  text: ReactNode;
  links?: GuideLink[];
  onClose: () => void;
  onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => void;
}) {
  const face = CHARACTER[pose];
  return (
    <div className="guide-hint" role="note" aria-label={labels.noteLabel} data-guide-hint={id} data-guide-pose={pose} onKeyDown={onKeyDown}>
      {face ? (
        <img className="guide-hint-face" src={face.src} alt="" width={face.width} height={face.height} loading="lazy" decoding="async" />
      ) : null}
      <div className="guide-hint-bubble">
        <p className="guide-hint-text">{text}</p>
        {links?.length ? (
          <ul className="guide-hint-links">
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href}>{l.label}</a>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <button type="button" className="guide-hint-close" aria-label={labels.close} onClick={onClose}>
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      </button>
    </div>
  );
}
