import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import ReadHead from "@/components/philosopher/ReadHead";
import Rows from "@/components/philosopher/Rows";
import { TAG_LEAD, piecesCount } from "@/components/philosopher/copy";
import { LOCALE } from "@/i18n/routing";
import { allTags, tagItems } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";
import AppLink from "@/components/AppLink";
import { modeTagPath, modesOfTag, tagPath } from "@/lib/routes";

type P = { params: Promise<{ tag: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => allTags().map((tag) => ({ tag }));

// Hebrew tags reach the page percent-encoded; decode once (a malformed escape is a 404, not a crash).
function decode(raw: string): string | undefined {
  try {
    return decodeURIComponent(raw);
  } catch {
    return undefined;
  }
}

export async function generateMetadata({ params }: P) {
  const tag = decode((await params).tag) ?? "";
  const t = await getTranslations({ locale: LOCALE, namespace: "labels" });
  const meta = pageMetadata(tagPath(tag), t("tagTitle", { tag }));
  // A tag that sits in one mode only has its real page there; this one repeats it, so it names that page as canonical.
  const modes = modesOfTag(tagItems(tag), tag);
  return modes.length === 1 ? { ...meta, alternates: { ...meta.alternates, canonical: modeTagPath(modes[0], tag) } } : meta;
}

export default async function TagPage({ params }: P) {
  const tag = decode((await params).tag);
  const items = tag ? tagItems(tag) : [];
  if (!tag || !items.length) notFound();
  const t = await getTranslations({ locale: LOCALE, namespace: "labels" });
  const m = await getTranslations({ locale: LOCALE, namespace: "modes" });
  const modes = modesOfTag(items, tag);
  return (
    <div className="read-page">
      <ReadHead title={t("tagTitle", { tag })} lead={TAG_LEAD} />
      {/* The same tag, one page per mode, in that mode's own layout. */}
      <section className="tag-modes" aria-labelledby="tag-modes-h">
        <h2 id="tag-modes-h">{t("tagByMode")}</h2>
        <ul className="link-list">
          {modes.map((x) => (
            <li key={x}>
              <AppLink href={modeTagPath(x, tag)}>{m(x)}</AppLink> <span>{piecesCount(items.filter((i) => i.mode === x).length)}</span>
            </li>
          ))}
        </ul>
      </section>
      <Rows items={items} headingLevel={2} showMode />
    </div>
  );
}
