"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { normalise } from "@/lib/modes";
import { NAV_DATA } from "@/lib/nav-data";

export interface NavItem {
  href: string;
  label: string;
}

/** Pages that sit under another section's link: a developer series is read from the blog, and the "How I work" pages
 * belong to the developer home (which hosts that section). Applied only when the target is one of the items. */
export const SECTION_OWNERS: readonly { prefix: string; owner: string }[] = NAV_DATA.sectionOwners;

/** You are here: the one item whose href is the longest prefix of the path (a post under a mode's home marks the
 * home; an article marks "articles"). None on pages outside every item, such as the home page. */
export function currentHref(pathname: string, items: NavItem[]): string | undefined {
  const normal = normalise(pathname);
  const owner = SECTION_OWNERS.find((o) => normal.startsWith(o.prefix) && items.some((i) => i.href === o.owner));
  const here = owner ? owner.owner : normal;
  return items
    // r14 (reader): "/" is a prefix of every path, so it is current on "/" alone.
    .filter((i) => (i.href === "/" ? here === "/" : here.startsWith(i.href)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

// The mode's sections. aria-current="page" marks where you are; the CSS gives it two cues (weight and underline).
export default function SectionNav({ items, label }: { items: NavItem[]; label: string }) {
  const current = currentHref(usePathname() ?? "/", items);
  return (
    <nav className="section-nav" aria-label={label}>
      <ul>
        {items.map((item) => (
          <li key={item.href}>
            <Link prefetch={false} href={item.href} aria-current={item.href === current ? "page" : undefined}>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
