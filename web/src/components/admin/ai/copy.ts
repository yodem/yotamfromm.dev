// G24: the admin "AI" section's Hebrew copy lives in messages/he.json under "admin.ai". Server components only.
// Run statuses, stage names and the approval form reuse he.json's existing "admin.runs" strings.
import { heT } from "@/i18n/he";

/** aiT("run.budgetUsed", { pct: 40 }): next-intl's {name} placeholders. */
export function aiT(key: string, values: Record<string, string | number> = {}): string {
  return heT("admin.ai")(key, values);
}
