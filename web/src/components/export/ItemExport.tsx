// The export panel for one item (r6 G27): the same small control in the head of every content page, in all three modes.
import { localeOfMode } from "@/i18n/routing";
import { markdownPath } from "@/lib/agents/twin";
import { itemPath } from "@/lib/routes";
import type { Item } from "@/lib/schema";
import ExportPanel from "./ExportPanel";

export default function ItemExport({ item }: { item: Pick<Item, "mode" | "slug" | "type" | "title"> }) {
  const url = itemPath(item as Item);
  return (
    <div className="item-export">
      <ExportPanel url={url} mdUrl={markdownPath(url)} title={item.title} locale={localeOfMode(item.mode)} />
    </div>
  );
}
