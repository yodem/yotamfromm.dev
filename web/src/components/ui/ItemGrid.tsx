import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { labelNames } from "@/components/labels";
import { Stagger } from "@/components/motion";
import { LATEST_PART, partsCount } from "@/components/together/copy";
import { LOCALE, localeOfMode } from "@/i18n/routing";
import { seriesItems } from "@/lib/content";
import { byCreated, createdOf } from "@/lib/created";
import { seriesPath } from "@/lib/routes";
import type { Item } from "@/lib/schema";
import Card, { itemCard, type CardLook } from "./Card";
import DraftTag from "./DraftTag";
import { INDEX_STEP } from "./index-step";
import MoreItems from "./MoreItems";

// R2: a listing of items as a grid of cards (one column on phones, two from 48rem, three from 64rem). Newest
// first is the caller's order. `parts` makes it an ordered series (an <ol>, each card with its part mark).
// `showMode` is for lists that mix the modes (the tag pages): each card wears its own mode's look and names it.
export default async function ItemGrid({
  items,
  look,
  headingLevel = 3,
  showMode = false,
  parts,
  priority = false,
  moreId,
}: {
  items: Item[];
  look: CardLook;
  headingLevel?: 2 | 3;
  showMode?: boolean;
  parts?: (item: Item, index: number) => ReactNode;
  /** The first card's cover loads eagerly (an index page whose grid is the first thing on it). */
  priority?: boolean;
  /** A long index: the list's id. Past the first step the cards fold behind a "show more" button (MoreItems.tsx). */
  moreId?: string;
}) {
  // A mode's own list speaks the mode's language; a list that mixes the modes (the tag pages) speaks the page's (Hebrew).
  const locale = showMode ? LOCALE : localeOfMode(look);
  const c = await getTranslations({ locale, namespace: "content" });
  const m = await getTranslations({ locale, namespace: "modes" });
  if (!items.length) return <p className="hint">{c("empty")}</p>;
  const folds = Boolean(moreId) && items.length > INDEX_STEP;
  const list = (
    <Stagger as={parts ? "ol" : "ul"} className="card-grid" data-look={look} id={moreId} data-step={folds ? "" : undefined}>
      {items.map((i, n) => (
        <li key={`${i.mode}/${i.slug}`}>
          <Card
            {...itemCard(i, showMode ? i.mode : look, showMode ? `${c(`type.${i.type}`)} · ${m(i.mode)}` : c(`type.${i.type}`), locale)}
            headingLevel={headingLevel}
            mark={parts?.(i, n)}
            priority={priority && n === 0}
          />
        </li>
      ))}
    </Stagger>
  );
  if (!folds) return list;
  // the button's words are made here (the client part has no messages): a full step, and the last, shorter one
  const rest = items.length % INDEX_STEP || INDEX_STEP;
  const labels = Object.fromEntries([INDEX_STEP, rest].map((n) => [n, c("more", { count: n })]));
  return (
    <>
      {list}
      <MoreItems listId={moreId!} total={items.length} labels={labels} />
    </>
  );
}

/** Series as cards: the first part's cover, the series name, how many parts are published and the latest one. */
export async function SeriesGrid({ mode, slugs, look, headingLevel = 3 }: { mode: "together" | "philosopher"; slugs: string[]; look: CardLook; headingLevel?: 2 | 3 }) {
  const c = await getTranslations({ locale: LOCALE, namespace: "content" });
  const names = await labelNames();
  const series = slugs.map((s) => ({ slug: s, parts: seriesItems(mode, s) })).filter((s) => s.parts.length);
  if (!series.length) return <p className="hint">{c("empty")}</p>;
  return (
    <Stagger as="ul" className="card-grid" data-look={look}>
      {series.map(({ slug, parts }) => {
        const latest = [...parts].sort(byCreated)[0];
        return (
          <li key={slug}>
            <Card
              look={look}
              href={seriesPath(mode, slug)!}
              title={names.series(slug)}
              cover={parts[0]}
              typeLabel={c("series")}
              date={createdOf(latest)}
              approx={latest.createdApprox}
              summary={`${partsCount(parts.length)}. ${LATEST_PART}: ${latest.title}`}
              tab={`${slug}/`}
              tags={<DraftTag item={latest} />}
              headingLevel={headingLevel}
            />
          </li>
        );
      })}
    </Stagger>
  );
}
