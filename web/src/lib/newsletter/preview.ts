// The admin's preview of this week's digest: exactly what runDigest would send now, with a dummy unsubscribe link.
import type { Item } from "../schema";
import { digestPeriod, renderDigest, selectDigestItems } from "./digest";

export type DigestPreview =
  | { count: 0; week: string }
  | { count: number; week: string; subject: string; html: string; text: string; titles: string[] };

/** `items` must be published items (getPublished); drafts are dropped again by selectDigestItems anyway. */
export function buildDigestPreview(items: Item[], now: Date, baseUrl: string): DigestPreview {
  const week = digestPeriod(now).key;
  const selected = selectDigestItems(items, now);
  if (selected.length === 0) return { count: 0, week };
  const r = renderDigest(selected, { baseUrl, unsubscribeUrl: `${baseUrl.replace(/\/+$/, "")}/#unsubscribe-link-in-the-real-email`, now });
  return { count: selected.length, week, subject: r.subject, html: r.html, text: r.text, titles: selected.map((i) => i.title) };
}
