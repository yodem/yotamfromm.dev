import ItemJsonLd from "@/components/seo/ItemJsonLd";
import { notFound } from "next/navigation";
import Reader from "@/components/philosopher/Reader";
import { philosopherArticles } from "@/lib/content";
import { publishedReader } from "@/lib/created";
import { pageMetadata } from "@/lib/metadata";
import { itemPath } from "@/lib/routes";

type P = { params: Promise<{ slug: string }> };
// Published items only (a draft or unknown slug is a 404); no runtime rendering of new slugs.
export const dynamicParams = false;
export const generateStaticParams = () => philosopherArticles().map((i) => ({ slug: i.slug }));
const find = (slug: string) => philosopherArticles().find((i) => i.slug === slug);

export async function generateMetadata({ params }: P) {
  const item = find((await params).slug);
  if (!item) return {};
  return pageMetadata(itemPath(item), item.title, item.summary, { type: "article", publishedTime: publishedReader(item).dateTime, modifiedTime: item.updatedAt });
}

// Read mode: components/philosopher/Reader (rose head band, 21:9 image, abstract, margins, end of reading).
export default async function Page({ params }: P) {
  const item = find((await params).slug);
  if (!item) notFound();
  return (
    <>
      <ItemJsonLd item={item} />
      <Reader item={item} />
    </>
  );
}
