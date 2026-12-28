// The verified-node motif: a filled check in --ok plus a word, so the state is never colour or glyph alone.
// `label` is the word ("אומת"); `detail` an optional short line after it (what was checked against what).
export default function VerifiedMark({ label, detail, className }: { label: string; detail?: string; className?: string }) {
  return (
    <span className={className ? `verified ${className}` : "verified"}>
      <svg className="verified-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <circle cx="8" cy="8" r="7" fill="currentColor" />
        <path className="verified-tick" d="M4.5 8.2 7 10.6l4.6-5" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="verified-label">{label}</span>
      {detail ? <span className="verified-detail">{detail}</span> : null}
    </span>
  );
}
