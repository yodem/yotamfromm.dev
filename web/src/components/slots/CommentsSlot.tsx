import { getTranslations } from "next-intl/server";
import { CommentsSlot as Comments } from "@/components/engagement/CommentsSlot";
import { LOCALE } from "@/i18n/routing";
import type { Item } from "@/lib/schema";

// End of reading on together and philosopher posts and articles (interface-v3), only when the item has comments on.
// Phase 3's client component (components/engagement/CommentsSlot, props {mode, slug}) loads and posts the comments;
// this wrapper places it and gives it the scene's look (slots.css .slot-comments).
export default async function CommentsSlot({ item }: { item: Pick<Item, "slug" | "mode" | "comments"> }) {
  if (!item.comments || item.mode === "developer") return null;
  const t = await getTranslations({ locale: LOCALE, namespace: "slots" });
  return (
    <div className="slot slot-comments" data-slot="comments" data-post={item.slug}>
      <Comments mode={item.mode} slug={item.slug} heading={t("comments")} />
    </div>
  );
}
