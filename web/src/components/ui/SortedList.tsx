"use client";

// A section's long index: the sort control, the cards in the chosen order and the "show more" fold.
// The server HTML is newest first and the page stays static; `?sort=` is read in the browser after mount and written
// with replaceState. Cards move by React key, so the order in the DOM is the order seen.
import { useEffect, useId, useLayoutEffect, useState, type ReactNode } from "react";
import { readViews, viewsOn } from "@/components/engagement/ViewCount";
import { INDEX_STEP } from "./index-step";
import MoreItems from "./MoreItems";
import { canSortByRead, loadedViews, orderOf, parseSort, withSort, type Sort } from "./sort-order";
import "./sorted-list.css";

export interface SortLabels {
  legend: string;
  options: Record<Sort, string>;
  /** Said once after a reader's choice. */
  now: Record<Sort, string>;
}

/** Counts that have not come by now count as not loaded. */
const COUNTS_WAIT = 8000;

const writeSort = (sort: Sort) => window.history.replaceState(null, "", withSort(window.location.href, sort));

export default function SortedList({
  listId,
  look,
  cards,
  labels,
  more,
}: {
  listId: string;
  look: string;
  /** Newest first. `id` is "mode/slug", the key of its view count. */
  cards: { id: string; card: ReactNode }[];
  labels: SortLabels;
  /** The words of the "show more" button, by how many it adds. */
  more: Record<number, string>;
}) {
  const name = useId();
  const [ready, setReady] = useState(false);
  const [choice, setChoice] = useState<Sort>("newest");
  const [views, setViews] = useState<number[] | null>(); // undefined: loading; null: off or unavailable
  const [shown, setShown] = useState(INDEX_STEP);
  const [moved, setMoved] = useState(false);
  const [said, setSaid] = useState("");

  useLayoutEffect(() => {
    setChoice(parseSort(window.location.search));
    setReady(true);
  }, []);

  // The same cached reads as the cards' own view counts, so this asks the server for nothing more.
  const ids = cards.map((c) => c.id).join(",");
  useEffect(() => {
    let open = true;
    const keys = ids.split(",");
    const got: (number | null)[] = keys.map(() => null);
    // once only: a count arriving later must not move the cards under the reader
    const settle = (all: (number | null)[] | null) => {
      if (!open) return;
      open = false;
      window.clearTimeout(late);
      setViews(loadedViews(all));
    };
    const late = window.setTimeout(() => settle(got), COUNTS_WAIT);
    viewsOn()
      .then((on) => (on ? Promise.all(keys.map((key, i) => readViews(key).then((n) => (got[i] = n)))) : null))
      .then(settle);
    return () => {
      open = false;
      window.clearTimeout(late);
    };
  }, [ids]);

  const offered = canSortByRead(views);
  // A link asked for "most read" and it cannot be honoured: newest, and the parameter goes.
  useEffect(() => {
    if (choice !== "read" || views === undefined || offered) return;
    setChoice("newest");
    writeSort("newest");
  }, [choice, views, offered]);

  const sort: Sort = choice === "read" && !offered ? "newest" : choice;
  // Once the cards have moved, the entrance motion is off for good: a re-inserted card would play it again.
  if (sort !== "newest" && !moved) setMoved(true);
  const folds = cards.length > INDEX_STEP;

  const choose = (next: Sort) => {
    setChoice(next);
    setMoved(true);
    setShown(INDEX_STEP);
    setSaid(labels.now[next]);
    writeSort(next);
  };

  return (
    // one box, so a parent grid's gap does not add to the space between the control and the cards
    <div className="sorted">
      <fieldset className="sort" disabled={!ready}>
        <legend className="sr-only">{labels.legend}</legend>
        <div className="sort-row">
          <span className="sort-label" aria-hidden="true">
            {labels.legend}
          </span>
          <div className="sort-track">
            {(["newest", "oldest", "read"] as const)
              .filter((o) => o !== "read" || offered)
              .map((o) => (
                <label key={o} className="sort-pick">
                  <input type="radio" name={name} value={o} checked={sort === o} onChange={() => choose(o)} />
                  <span>{labels.options[o]}</span>
                </label>
              ))}
          </div>
        </div>
      </fieldset>
      <p className="sr-only" role="status">
        {said}
      </p>
      <ul className={moved ? "card-grid" : "stagger card-grid"} data-look={look} id={listId} data-step={folds ? "" : undefined}>
        {orderOf(cards.length, sort, views).map((i, position) => (
          <li key={cards[i].id} data-shown={position >= INDEX_STEP && position < shown ? "" : undefined}>
            {cards[i].card}
          </li>
        ))}
      </ul>
      {folds ? <MoreItems listId={listId} total={cards.length} shown={shown} labels={more} onMore={setShown} /> : null}
    </div>
  );
}
