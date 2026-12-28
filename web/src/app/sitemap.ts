import type { MetadataRoute } from "next";
import { getPage } from "@/lib/content";
import { publicRoutes } from "@/lib/routes";
import { itemAt, itemModified, listModified } from "@/lib/seo/routes";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-static";

// The single list of public routes, derived from the content (scripts/export-public.mjs reads it). Canonical,
// published URLs only. lastModified is the content's own date (updatedAt, else publishedAt); a page with no honest
// date has none (never the build time). Cover images are listed. `alternates.languages` stays empty until a second locale.
function aboutModified(): string | undefined {
  try {
    return getPage("about").updatedAt || undefined;
  } catch {
    return undefined; // no about page in this content dir: no date rather than a guessed one
  }
}

export default function sitemap(): MetadataRoute.Sitemap {
  const lists = listModified();
  return publicRoutes().map((p) => {
    const item = itemAt(p);
    const modified = item ? itemModified(item) : p === "/about/" ? aboutModified() : lists.get(p);
    return {
      url: `${siteUrl()}${p}`,
      ...(modified ? { lastModified: modified } : {}),
      ...(item?.image ? { images: [`${siteUrl()}${item.image.src}`] } : {}),
    };
  });
}
