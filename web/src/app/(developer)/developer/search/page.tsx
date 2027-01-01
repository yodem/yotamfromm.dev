import SearchRoute from "@/components/search/SearchRoute";
import { copyOf } from "@/i18n/he";
import { pageMetadata } from "@/lib/metadata";

export function generateMetadata() {
  const s = copyOf("en").search;
  return pageMetadata("/developer/search/", s.title, s.lead, { unlisted: true });
}

export default function Search() {
  return <SearchRoute locale="en" />;
}
