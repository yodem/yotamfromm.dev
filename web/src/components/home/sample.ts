import { leadPiece, withoutLead } from "@/components/philosopher/order";
import type { Item } from "@/lib/schema";
import { RECENT_PER_MODE, type HOME_MODES } from "./config";

type HomeMode = (typeof HOME_MODES)[number];

/**
 * A mode's newest real items (no samples), newest first (the caller passes the mode's items, already newest first,
 * from pageItems). The philosopher's first card is the same lead as the philosopher home (Jewish philosophy first,
 * P2), and its projects are not shown. `n` items (default RECENT_PER_MODE).
 */
export function newestItems(m: HomeMode, items: Item[], n: number = RECENT_PER_MODE): Item[] {
  const real = items.filter((i) => i.mode === m && !i.sample && (m !== "philosopher" || i.type !== "project"));
  if (m !== "philosopher") return real.slice(0, n);
  const lead = leadPiece(real);
  return (lead ? [lead, ...withoutLead(real, lead)] : real).slice(0, n);
}
