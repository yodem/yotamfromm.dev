import ItemGrid from "@/components/ui/ItemGrid";
import type { Item } from "@/lib/schema";
import "@/styles/philosopher.css";

// R2 (round 3): what used to be the philosopher's rows is now a grid of cards (components/ui/ItemGrid). Kept as a thin
// wrapper for the pages that still import it (the tag pages, which mix the modes: `showMode` gives each card its own
// mode's look). `parts` turns it into an ordered series with "חלק n".
export default async function Rows({
  items,
  headingLevel = 3,
  showMode = false,
  parts,
}: {
  items: Item[];
  headingLevel?: 2 | 3;
  showMode?: boolean;
  /** Kept for old callers; every card shows its cover. */
  covers?: boolean;
  parts?: (item: Item) => string;
}) {
  return (
    <ItemGrid
      items={items}
      look="philosopher"
      headingLevel={headingLevel}
      showMode={showMode}
      parts={parts ? (i) => <p className="ph-part">{parts(i)}</p> : undefined}
    />
  );
}
