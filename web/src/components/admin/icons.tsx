import type { ItemType, Mode } from "@/lib/schema";

// The admin's markers (r10b AD1, R-UX-39): one icon per mode and one per content type, so a row says what it is
// before its words do. Inline SVG paths in currentColor, decorative (the label beside the icon carries the meaning).
// Data, not branches: a new mode or type is one entry here.

type Shape = readonly string[];

/** developer: a terminal prompt; together: two linked rings; philosopher: an open book. */
export const MODE_PATHS: Record<Mode, Shape> = {
  developer: ["M4 6l5 6-5 6", "M12 18h8"],
  together: ["M9 8a5 5 0 1 0 0 8", "M15 8a5 5 0 1 1 0 8", "M9 12h6"],
  philosopher: ["M12 6c-2-1.5-5-2-8-1.5V18c3-.5 6 0 8 1.5", "M12 6c2-1.5 5-2 8-1.5V18c-3-.5-6 0-8 1.5", "M12 6v13.5"],
};

/** post: a page; article: a long page with sections; study: a notebook; project: a box. */
export const TYPE_PATHS: Record<ItemType | "series", Shape> = {
  post: ["M7 3h7l4 4v14H7z", "M14 3v4h4", "M10 12h5", "M10 16h5"],
  article: ["M6 3h12v18H6z", "M9 7h6", "M9 11h6", "M9 15h3"],
  study: ["M6 4h11a1 1 0 0 1 1 1v15H7a1 1 0 0 1-1-1z", "M6 17h12", "M10 8h4"],
  project: ["M4 8l8-4 8 4v8l-8 4-8-4z", "M4 8l8 4 8-4", "M12 12v8"],
  series: ["M5 7h14", "M5 12h14", "M5 17h14", "M3 7h0", "M3 12h0", "M3 17h0"],
};

/** Screens of the sidebar that are not content. */
export const AREA_PATHS = {
  overview: ["M4 4h7v7H4z", "M13 4h7v4h-7z", "M13 10h7v10h-7z", "M4 13h7v7H4z"],
  content: ["M8 3h9l3 3v12H8z", "M5 6v15h11", "M11 9h6", "M11 13h6"],
  audience: ["M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M3 20c0-3 2.5-5 5-5s5 2 5 5", "M16 11a2.5 2.5 0 1 0 0-5", "M15 15c3 0 6 2 6 5"],
  ai: ["M12 3v3", "M12 18v3", "M3 12h3", "M18 12h3", "M8 8h8v8H8z", "M11 11h2v2h-2z"],
  media: ["M4 5h16v14H4z", "M4 16l5-5 4 4 3-3 4 4", "M15 9h0"],
  analytics: ["M4 20V10", "M10 20V4", "M16 20v-7", "M22 20H2"],
  labels: ["M4 4h8l8 8-8 8-8-8z", "M8 8h0"],
} as const;
export type AdminArea = keyof typeof AREA_PATHS;

function Svg({ paths, className }: { paths: Shape; className: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

/** The mode's icon, painted in the mode's own ink (admin.css .adm-mode[data-mode]). */
export function ModeIcon({ mode }: { mode: Mode }) {
  return (
    <span className="adm-mode" data-mode={mode}>
      <Svg paths={MODE_PATHS[mode]} className="adm-icon" />
    </span>
  );
}

export function TypeIcon({ type }: { type: ItemType | "series" }) {
  return <Svg paths={TYPE_PATHS[type]} className="adm-icon adm-type-icon" />;
}

export function AreaIcon({ area }: { area: AdminArea }) {
  return <Svg paths={AREA_PATHS[area]} className="adm-icon" />;
}
