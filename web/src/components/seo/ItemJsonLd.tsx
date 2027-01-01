import JsonLd from "@/components/seo/JsonLd";
import { localeOfMode } from "@/i18n/routing";
import { crumbLabels } from "@/lib/breadcrumb-labels";
import { trailFor } from "@/lib/breadcrumbs";
import { publishedReader } from "@/lib/created";
import { articleNode, breadcrumbList, pageGraph } from "@/lib/seo/jsonld";
import { itemPath } from "@/lib/routes";
import type { Item } from "@/lib/schema";

/** r7 O3: BlogPosting (Article for philosopher articles) plus a BreadcrumbList (home, then the visible trail) for one item page. Real dates only. */
export default function ItemJsonLd({ item }: { item: Item }) {
  const path = itemPath(item);
  // The visible trail (mode, section, title) under a home crumb, from the same function the page's breadcrumb uses.
  const locale = localeOfMode(item.mode);
  const labels = crumbLabels(locale);
  const trail = trailFor(path, { labels, titles: { [path]: item.title } }) ?? [];
  return (
    <JsonLd
      data={pageGraph(
        articleNode({
          path,
          headline: item.title,
          description: item.summary || undefined,
          type: item.type === "article" ? "Article" : "BlogPosting",
          inLanguage: item.lang,
          datePublished: publishedReader(item).dateTime, // month only when estimated
          dateModified: item.updatedAt,
          image: item.image?.src,
          tags: item.tags,
        }),
        breadcrumbList([{ name: labels.home, path: "/" }, ...trail.map((c) => ({ name: c.name, path: c.href ?? path }))]),
      )}
    />
  );
}
