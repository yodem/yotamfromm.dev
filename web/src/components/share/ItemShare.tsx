// The share control for one item (2026-11-03): a "שיתוף" button beside the export button in the head of a content
// page, and again at the end of the reading. Server half: canonical URL and labels; the menu is ShareClient.tsx.
import { copyOf } from "@/i18n/he";
import { localeOfMode } from "@/i18n/routing";
import { itemPath } from "@/lib/routes";
import type { Item } from "@/lib/schema";
import { siteUrl } from "@/lib/site";
import ShareClient, { type ShareCopy } from "./ShareClient";

export default function ItemShare({ item, className }: { item: Pick<Item, "mode" | "slug" | "type" | "title">; className?: string }) {
  const url = new URL(itemPath(item as Item), siteUrl()).toString();
  const copy = copyOf(localeOfMode(item.mode)).share as ShareCopy;
  return (
    <div className={className ? `item-share ${className}` : "item-share"}>
      <ShareClient url={url} title={item.title} copy={copy} />
    </div>
  );
}
