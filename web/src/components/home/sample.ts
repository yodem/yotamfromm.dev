import { leadPiece, withoutLead } from "@/components/philosopher/order";
import type { Item } from "@/lib/schema";
import type { HOME_MODES } from "./config";

type HomeMode = (typeof HOME_MODES)[number];

/** How many of a mode's newest items its stage panel shows (r6 G2, G3). */
export const SAMPLE_SIZE = 3;

/**
 * A mode's newest real items (no samples), newest first (the caller passes the mode's items, already newest first,
 * from pageItems). The philosopher's first card is the same lead as the philosopher home (Jewish philosophy first,
 * P2), and its projects are not shown. `n` items (default SAMPLE_SIZE; the home story's fan asks for FAN_SIZE).
 */
export function newestItems(m: HomeMode, items: Item[], n: number = SAMPLE_SIZE): Item[] {
  const real = items.filter((i) => i.mode === m && !i.sample && (m !== "philosopher" || i.type !== "project"));
  if (m !== "philosopher") return real.slice(0, n);
  const lead = leadPiece(real);
  return (lead ? [lead, ...withoutLead(real, lead)] : real).slice(0, n);
}
