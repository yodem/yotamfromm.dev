// The photo is a labelled placeholder, never a generated face. A doorway outline (the site's motif) at low weight
// so the frame does not read as broken; `label` ("מקום לתמונה") is visible and is the accessible name.
export default function PortraitPlaceholder({ label, note, className }: { label: string; note?: string; className?: string }) {
  return (
    <div className={className ? `portrait ${className}` : "portrait"} role="img" aria-label={note ? `${label}, ${note}` : label}>
      <svg className="portrait-art" viewBox="0 0 40 50" aria-hidden="true" focusable="false">
        <path d="M8 46V18a12 12 0 0 1 24 0v28" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M4 46h32" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="20" cy="20" r="2" fill="currentColor" />
      </svg>
      <span className="portrait-label" aria-hidden="true">
        {label}
        {note ? <span className="portrait-note">{note}</span> : null}
      </span>
    </div>
  );
}
