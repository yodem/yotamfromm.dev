import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { localeOfMode } from "@/i18n/routing";
import { modeTagItems, tagItems } from "@/lib/content";
import { pageMetadata } from "@/lib/metadata";
import { modeTagPath, modesOfTag, tagPath } from "@/lib/routes";
import type { Mode } from "@/lib/schema";
import AppLink from "./AppLink";
import SceneHead from "./scene/SceneHead";
import ListHead from "./philosopher/ListHead";
import ItemGrid from "./ui/ItemGrid";

export type TagParams = { params: Promise<{ tag: string }> };

// Non-ASCII tags reach the page percent-encoded; decode once (a malformed escape is a 404, not a crash).
export function decodeTag(raw: string): string | undefined {
  try {
    return decodeURIComponent(raw);
  } catch {
    return undefined;
  }
}

export async function modeTagMetadata(mode: Mode, { params }: TagParams) {
  const tag = decodeTag((await params).tag) ?? "";
  const t = await getTranslations({ locale: localeOfMode(mode), namespace: "labels" });
  return pageMetadata(modeTagPath(mode, tag), t("tagTitle", { tag }));
}

// A tag inside one mode (/developer/tags/x/): only that mode's items, in that mode's own layout (the same wrappers as
// its blog index; the philosopher uses its rose list head like a category). 404 when nothing published in the mode
// carries the tag. When the tag also sits in other modes, one line leads to the cross-mode page.
export default async function ModeTagPage({ mode, params }: { mode: Mode } & TagParams) {
  const tag = decodeTag((await params).tag);
  const items = tag ? modeTagItems(mode, tag) : [];
  if (!tag || !items.length) notFound();
  const locale = localeOfMode(mode);
  const t = await getTranslations({ locale, namespace: "labels" });
  const m = await getTranslations({ locale, namespace: "modes" });
  const title = t("tagTitle", { tag });
  const lead = t("tagLeadMode", { mode: m(mode) });
  const elsewhere = modesOfTag(tagItems(tag), tag).length > 1;
  const more = elsewhere ? (
    <p className="tag-elsewhere">
      {t("tagElsewhere")} <AppLink href={tagPath(tag)}>{t("tagAllModes")}</AppLink>
    </p>
  ) : null;
  if (mode === "philosopher") {
    return (
      <div className="ph-list">
        <ListHead title={title} lead={lead} />
        <ItemGrid items={items} look="philosopher" headingLevel={2} priority moreId="tag-list" />
        {more}
      </div>
    );
  }
  const wrap = mode === "developer" ? "dev dev-index wide-index" : "bt-home bt-index wide-index";
  return (
    <div className={wrap}>
      <SceneHead mode={mode} title={title} intro={lead} />
      <ItemGrid items={items} look={mode} headingLevel={2} priority moreId="tag-list" />
      {more}
    </div>
  );
}
