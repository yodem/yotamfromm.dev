// The share control again at the end of the reading (2026-11-03): one quiet line and the same menu.
import { copyOf } from "@/i18n/he";
import { localeOfMode } from "@/i18n/routing";
import type { Item } from "@/lib/schema";
import ItemShare from "./ItemShare";

export default function ShareEnd({ item }: { item: Pick<Item, "mode" | "slug" | "type" | "title"> }) {
  const { endLead } = copyOf(localeOfMode(item.mode)).share;
  return (
    <div className="read-share-end">
      <p>{endLead}</p>
      <ItemShare item={item} className="share-end" />
    </div>
  );
}
