import type { Locale } from "@/i18n/routing";
import { draftBanner } from "@/lib/site";

// The banner at the top of a draft's own page in the local preview (PREVIEW_DRAFTS=1). `locale` is the page's.
export default function DraftBanner({ item, locale = "he" }: { item: { status: string }; locale?: Locale }) {
  if (item.status !== "draft") return null;
  return (
    <p className="draft-banner" role="note" data-draft="true">
      {draftBanner(locale)}
    </p>
  );
}
