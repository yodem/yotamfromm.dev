// The guide's gentle nudge at the end of reading (r6 G21): the next piece, and the newsletter when the page has one.
// Dismissible and remembered per visitor (GuideHint); it never blocks the page and shows after hydration only.
import { nextToRead } from "@/lib/content";
import { itemPath } from "@/lib/routes";
import type { Item } from "@/lib/schema";
import { GuideHint } from "./Guide";
import { localeOfMode } from "@/i18n/routing";
import { guideCopy } from "./copy";

export default function ArticleEndHint({ item, subscribe = true }: { item: Item; subscribe?: boolean }) {
  const locale = localeOfMode(item.mode);
  const G = guideCopy(locale);
  const next = nextToRead(item, 1)[0];
  const links = [
    ...(next ? [{ href: itemPath(next), label: G.hints.articleEndNext }] : []),
    ...(subscribe ? [{ href: "#subscribe", label: G.hints.articleEndSubscribe }] : []),
  ];
  return <GuideHint id="article-end" place="article-end" text={G.hints.articleEnd} links={links} locale={locale} />;
}
