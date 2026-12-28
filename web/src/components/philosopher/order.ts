// Which piece leads the Philosopher home (P2). Yotam's main interest is Jewish philosophy, not Talmud layers: the
// newest real (non-sample) piece in a Jewish-philosophy category leads; then the newest real piece that is not
// Talmud; then the newest piece that is not Talmud; then anything. Pure: the page passes items newest first.

/** Categories that count as Jewish philosophy (slugs from content/labels.json). Society, war and state essays
 * ("jewish-thought-and-society", "zionism-and-the-state") are his too but are not the philosophy that should lead. */
export const JEWISH_PHILOSOPHY = new Set([
  "medieval-jewish-philosophy",
  "modern-jewish-thought",
  "kabbalah",
  "kabbalah-and-philosophy",
]);

/** Categories that never lead (they stay reachable as series and in the lists). */
export const NEVER_LEADS = new Set(["talmud"]);

type Leadable = { slug: string; category: string; sample: boolean };

export function leadPiece<T extends Leadable>(items: T[]): T | undefined {
  const real = items.filter((i) => !i.sample);
  return (
    real.find((i) => JEWISH_PHILOSOPHY.has(i.category)) ??
    real.find((i) => !NEVER_LEADS.has(i.category)) ??
    items.find((i) => !NEVER_LEADS.has(i.category)) ??
    items[0]
  );
}

/** The list without the lead, order kept. */
export const withoutLead = <T extends { slug: string }>(items: T[], lead: T | undefined): T[] =>
  lead ? items.filter((i) => i.slug !== lead.slug) : items;
