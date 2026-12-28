"use client";

import { usePathname } from "next/navigation";
import AppLink from "./AppLink";
import { parentOf, trailFor, type CrumbData } from "@/lib/breadcrumbs";

// The breadcrumb trail (a <nav> of its own, above <main>: the header keeps its one landmark, R-UX-17). The last crumb is
// the page you are on: text, aria-current="page", cut with an ellipsis in CSS when it is long (the full title stays in
// the DOM and in `title`). Below 48rem only the back link shows, to the parent. Nothing on the home, a mode's home or a
// 404. Styles: styles/breadcrumbs.css.
export default function BreadcrumbTrail({ data, aria, backPrefix, backHome }: { data: CrumbData; aria: string; backPrefix: string; backHome: string }) {
  const trail = trailFor(usePathname() ?? "/", data);
  if (!trail) return null;
  const parent = parentOf(trail);
  return (
    <nav className="crumbs" aria-label={aria}>
      {parent?.href ? (
        <AppLink className="crumb-back" href={parent.href}>
          <span className="crumb-arrow" aria-hidden="true" />
          {parent.href === "/" ? backHome : `${backPrefix}${parent.name}`}
        </AppLink>
      ) : null}
      <ol>
        {trail.map((c, i) => (
          <li key={`${i}-${c.name}`}>
            {c.href && i < trail.length - 1 ? (
              <AppLink href={c.href}>{c.name}</AppLink>
            ) : (
              <span aria-current="page" title={c.name} dir="auto">
                {c.name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
