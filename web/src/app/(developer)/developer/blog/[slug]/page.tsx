import ItemJsonLd from "@/components/seo/ItemJsonLd";
import { notFound } from "next/navigation";
import DevReadPage from "@/components/developer/read/DevReadPage";
import { posts } from "@/components/developer/data";
import { publishedReader } from "@/lib/created";
import { pageMetadata } from "@/lib/metadata";
import { itemPath } from "@/lib/routes";
import "@/styles/developer.css";

type P = { params: Promise<{ slug: string }> };
// Published items only (a draft or unknown slug is a 404); no runtime rendering of new slugs.
export const dynamicParams = false;
export const generateStaticParams = () => posts().map((i) => ({ slug: i.slug }));
const find = (slug: string) => posts().find((i) => i.slug === slug);

export async function generateMetadata({ params }: P) {
  const item = find((await params).slug);
  if (!item) return {};
  return pageMetadata(itemPath(item), item.title, item.summary, { type: "article", publishedTime: publishedReader(item).dateTime, modifiedTime: item.updatedAt });
}

export default async function Page({ params }: P) {
  const item = find((await params).slug);
  if (!item) notFound();
  return (
    <div className="dev dev-post dr-page">
      <ItemJsonLd item={item} />
      <DevReadPage item={item} />
    </div>
  );
}
