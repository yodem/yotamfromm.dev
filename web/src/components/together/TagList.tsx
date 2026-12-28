import { getTranslations } from "next-intl/server";
import AppLink from "@/components/AppLink";
import { LOCALE } from "@/i18n/routing";
import { modeTagPath } from "@/lib/routes";

// Tags as the site's chips in the body face (r6 G22: no mono "#tag" file look), each a link to its tag page in the together scope (a
// shared look, so AppLink).
export default async function TagList({ tags }: { tags: string[] }) {
  if (!tags.length) return null;
  const c = await getTranslations({ locale: LOCALE, namespace: "content" });
  return (
    <ul className="bt-tags" aria-label={c("tags")}>
      {tags.map((tag) => (
        <li key={tag}>
          <AppLink href={modeTagPath("together", tag)}>{tag}</AppLink>
        </li>
      ))}
    </ul>
  );
}
