// Whole-page scroll depth as a pure function: which of 25/50/75/100 percent are newly reached. The caller keeps the
// list of already sent milestones and resets it on a route change. A page that fits the viewport (or barely scrolls)
// sends nothing: there is no scrolling to measure there. Percent is how far the viewport's bottom has got into the page.
export const SCROLL_MILESTONES = [25, 50, 75, 100] as const;
const MIN_SCROLLABLE = 1.2;
const END_TOLERANCE = 2;

export function nextScrollMilestones(sent: readonly number[], scrollTop: number, viewportHeight: number, docHeight: number): number[] {
  if (!(viewportHeight > 0) || !(docHeight > viewportHeight * MIN_SCROLLABLE)) return [];
  const bottom = Math.max(0, scrollTop) + viewportHeight;
  const pct = Math.min(100, (bottom / docHeight) * 100);
  const atEnd = bottom >= docHeight - END_TOLERANCE;
  return SCROLL_MILESTONES.filter((m) => !sent.includes(m) && (m === 100 ? atEnd : pct >= m));
}
