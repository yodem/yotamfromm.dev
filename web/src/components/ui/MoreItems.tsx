"use client";

import { flushSync } from "react-dom";
import { INDEX_STEP } from "./index-step";
import "./more-items.css";

/**
 * The "show more" button under a long card list. Every card is in the server HTML; the stylesheet folds the ones past the
 * first step only when script ran (html[data-theme] is set by the theme script), so without script the whole list shows.
 * The list (SortedList.tsx) owns how many are open. A press unfolds the next step and moves the focus to its first card.
 */
export default function MoreItems({ listId, total, shown, labels, onMore }: { listId: string; total: number; shown: number; labels: Record<number, string>; onMore: (shown: number) => void }) {
  const next = Math.min(INDEX_STEP, total - shown);
  if (next <= 0) return null;
  const more = () => {
    flushSync(() => onMore(shown + next));
    document.getElementById(listId)?.children[shown]?.querySelector<HTMLElement>("a[href]")?.focus();
  };
  return (
    <p className="more-items">
      <button type="button" className="btn" aria-controls={listId} onClick={more}>
        {labels[next]}
      </button>
    </p>
  );
}
