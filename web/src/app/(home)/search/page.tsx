import SearchRoute from "@/components/search/SearchRoute";
import { copyOf } from "@/i18n/he";
import { pageMetadata } from "@/lib/metadata";

export function generateMetadata() {
  const s = copyOf("he").search;
  return pageMetadata("/search/", s.title, s.lead, { unlisted: true });
}

export default function Search() {
  return <SearchRoute locale="he" />;
}
