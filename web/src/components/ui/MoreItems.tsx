"use client";

import { useState } from "react";
import { INDEX_STEP } from "./index-step";
import "./more-items.css";

/**
 * The "show more" button under a long card list. Every card is in the server HTML; the stylesheet folds the ones past the
 * first step only when script ran (html[data-theme] is set by the theme script), so without script the whole list shows.
 * A press unfolds the next step and moves the focus to its first card.
 */
export default function MoreItems({ listId, total, labels }: { listId: string; total: number; labels: Record<number, string> }) {
  const [shown, setShown] = useState(INDEX_STEP);
  const next = Math.min(INDEX_STEP, total - shown);
  if (next <= 0) return null;
  const more = () => {
    const items = [...(document.getElementById(listId)?.children ?? [])];
    for (const li of items.slice(shown, shown + next)) li.setAttribute("data-shown", "");
    items[shown]?.querySelector<HTMLElement>("a[href]")?.focus();
    setShown(shown + next);
  };
  return (
    <p className="more-items">
      <button type="button" className="btn" aria-controls={listId} onClick={more}>
        {labels[next]}
      </button>
    </p>
  );
}
