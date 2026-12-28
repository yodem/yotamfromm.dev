// Reading depth as a pure state machine: no DOM, no timers. The component measures and feeds inputs; this decides
// which GA4 events are due.
//   - article_progress at 25/50/75 percent of the body, each once, ascending. Percent read is how far the viewport
//     bottom has got into the body, clamped to 0..100.
//   - article_complete once: after 75 was sent AND acknowledged (ackSent75: the component's gaEvent really sent it,
//     i.e. it passed the consent gate; a 75 consumed before consent is not replayed and never leads to complete) AND the end is in view AND the page is visible AND at least
//     COMPLETE_AFTER_MS have passed since mount (a short article in view on load is not "read" in a blink).
export const MILESTONES = [25, 50, 75] as const;
export const COMPLETE_AFTER_MS = 15000;

export interface ReadState {
  sent: readonly number[];
  complete: boolean;
  /** 75 was really sent (gaEvent passed the gate); set by ackSent75. */
  acked75: boolean;
}

export interface ReadInput {
  /** The body's top and height, document-relative (px). */
  top: number;
  height: number;
  /** The viewport's bottom edge, document-relative (px). */
  viewportBottom: number;
  endInView: boolean;
  visible: boolean;
  elapsedMs: number;
}

export type ReadEvent = { name: "article_progress"; percent: string } | { name: "article_complete" };

export const INITIAL_READ_STATE: ReadState = { sent: [], complete: false, acked75: false };

/**
 * Whether the end of the body has reached the viewport (or been scrolled past), from the body's own client rectangle.
 * No sentinel element: an absolutely placed one sits at a grid container's start, not after the body.
 */
export function bodyEndInView(rect: { bottom: number; height: number }, viewportHeight: number): boolean {
  return rect.height > 0 && rect.bottom <= viewportHeight;
}

/** Records that the 75 milestone actually went out. */
export function ackSent75(state: ReadState): ReadState {
  return state.acked75 ? state : { ...state, acked75: true };
}

export function nextReadEvents(state: ReadState, input: ReadInput): { state: ReadState; events: ReadEvent[] } {
  if (!(input.height > 0)) return { state, events: [] };
  const read = Math.min(100, Math.max(0, ((input.viewportBottom - input.top) / input.height) * 100));
  const events: ReadEvent[] = [];
  const sent = [...state.sent];
  for (const m of MILESTONES) {
    if (read >= m && !sent.includes(m)) {
      sent.push(m);
      events.push({ name: "article_progress", percent: String(m) });
    }
  }
  let complete = state.complete;
  if (!complete && state.acked75 && sent.includes(75) && input.endInView && input.visible && input.elapsedMs >= COMPLETE_AFTER_MS) {
    complete = true;
    events.push({ name: "article_complete" });
  }
  return { state: { sent, complete, acked75: state.acked75 }, events };
}
