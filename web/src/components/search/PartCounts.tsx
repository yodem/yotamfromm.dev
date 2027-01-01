// Below 64rem the panels stack: a row of three counts jumps to each. The jump moves the focus and leaves the address
// alone. A part with none is not a link: its panel is hidden there.
import { nameAttrs, type Part } from "./SidePanel";

export default function PartCounts({ label, parts }: { label: string; parts: (Part & { count: number })[] }) {
  return (
    <nav className="jump" aria-label={label}>
      <ul>
        {parts.map((p) => {
          const inside = (
            <>
              <i className="mode-dot" data-mode={p.mode} aria-hidden="true" />
              <span {...nameAttrs(p)}>{p.name}</span>
              <b>{p.count}</b>
            </>
          );
          return (
            <li key={p.mode}>
              {p.count ? (
                <a
                  href={`#side-${p.mode}`}
                  onClick={(e) => {
                    e.preventDefault();
                    const panel = document.getElementById(`side-${p.mode}`);
                    panel?.scrollIntoView();
                    panel?.focus({ preventScroll: true });
                  }}
                >
                  {inside}
                </a>
              ) : (
                <span data-empty="">{inside}</span>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
