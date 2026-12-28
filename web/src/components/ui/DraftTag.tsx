import { dirOf, type Locale } from "@/i18n/routing";
import { draftLabel } from "@/lib/site";

// "Draft: not published": marks a draft wherever it is listed. Only drafts in the local preview (PREVIEW_DRAFTS=1) ever
// reach a page, so this never renders on the public site. `locale` is the page's language (Hebrew by default).
export default function DraftTag({ item, className, locale = "he" }: { item: { status: string }; className?: string; locale?: Locale }) {
  if (item.status !== "draft") return null;
  return (
    <span className={className ? `draft-tag ${className}` : "draft-tag"} lang={locale} dir={dirOf(locale)} data-draft="true">
      {draftLabel(locale)}
    </span>
  );
}
