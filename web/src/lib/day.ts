// A calendar day in content. Pure, no imports: the content schema and the editor's client-side rules share it.

/** True for a real day written YYYY-MM-DD: "2026-02-30" and "2026-13-01" are not. */
export const isRealDay = (s: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};
