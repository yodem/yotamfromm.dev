// Below 64rem the panels stack: a row of three counts jumps to each. The jump moves the focus and leaves the address
// alone (the words live after the #).
import { nameAttrs, type Part } from "./SidePanel";

export default function PartCounts({ label, parts }: { label: string; parts: (Part & { count: number })[] }) {
  return (
    <nav className="jump" aria-label={label}>
      <ul>
        {parts.map((p) => (
          <li key={p.mode}>
            <a
              href={`#side-${p.mode}`}
              data-empty={p.count ? undefined : ""}
              onClick={(e) => {
                e.preventDefault();
                const panel = document.getElementById(`side-${p.mode}`);
                panel?.scrollIntoView();
                panel?.focus({ preventScroll: true });
              }}
            >
              <i className="mode-dot" data-mode={p.mode} aria-hidden="true" />
              <span {...nameAttrs(p)}>{p.name}</span>
              <b>{p.count}</b>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
