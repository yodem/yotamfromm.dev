import { AREA_PATHS, MODE_PATHS, TYPE_PATHS } from "@/components/admin/icons";
import type { Mode } from "@/lib/modes";

// The home stage's card icons (r12 round 3): the same stroke set as the admin's markers (admin/icons.tsx), so the site
// has one icon language. Decorative: the card's own words carry the meaning.

type Shape = readonly string[];

/** The mode's mark on its primary card: the developer's prompt, the together rings, the philosopher's open book. */
export const MODE_ICON = MODE_PATHS as Record<Mode, Shape>;

/** One icon per paragraph card, picked from what the paragraph is about (messages `home.more.<mode>.p1..p3`). */
export const MORE_ICONS: Record<Mode, readonly [Shape, Shape, Shape]> = {
  // studies at Bar-Ilan (a notebook) · articles and the blog (a long page) · posts by series or topic (a list)
  philosopher: [TYPE_PATHS.study, TYPE_PATHS.article, TYPE_PATHS.series],
  // building tools and studying texts as one (a box) · tools that learn from texts (a chip) · start from the newest post (a page)
  together: [TYPE_PATHS.project, AREA_PATHS.ai, TYPE_PATHS.post],
  // tools for AI agents (a chip) · plugins, workflows and the quote-checking pipeline (a box) · project pages and the blog (a page)
  developer: [AREA_PATHS.ai, TYPE_PATHS.project, TYPE_PATHS.post],
};

export default function StageIcon({ paths, className }: { paths: Shape; className: string }) {
  return (
    <span className={className} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" focusable="false">
        {paths.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
    </span>
  );
}
