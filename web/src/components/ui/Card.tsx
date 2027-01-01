import type { ReactNode } from "react";
import ViewCount from "@/components/engagement/ViewCount";
import TransitionLink from "@/components/motion/TransitionLink";
import { openingLines } from "@/components/philosopher/body";
import ImageSlot from "@/components/slots/ImageSlot";
import type { Locale } from "@/i18n/routing";
import { langAttrs, localeOfMode } from "@/i18n/routing";
import { createdOf, readerDate } from "@/lib/created";
import { itemPath } from "@/lib/routes";
import type { Item, Mode } from "@/lib/schema";
import DraftTag from "./DraftTag";
import SampleTag from "./SampleTag";
import "@/styles/cards.css";

// R2 (Yotam, round 3): every listing of posts, articles, projects and series is a card: cover, title, type, date,
// a one-line summary and the views. This overrides the UX book's "no identical card grids" ban at his request.
// Each mode dresses the same card in its own look (styles/cards.css, data-look):
//   philosopher: rounded paper (r4 H4-10) with a book-cloth spine at the top;
//   developer:   an editor pane: the surface ground, a bold sans title;
//   together:    warm paper with the rose-to-teal spine along the top edge.
// r14 (reader): no card shows a `.md` file tab any more ("file names can be intimidating"); itemCard sets no `tab`.
// The optional `tab` prop and its developer-look rendering stay for a caller that passes one.
// One link per card: the title, stretched over the whole card. The cover repeats that link, so it is hidden from
// assistive tech and the tab order. Nothing moves on hover (no image moving on hover): the frame and title change.
export type CardLook = "developer" | "philosopher" | "together";

export interface CardProps {
  look: CardLook;
  href: string;
  title: string;
  /** The item whose cover the card shows (a series shows its first part's cover). */
  cover: Pick<Item, "image">;
  /** The type word: post, article, study, project, series (in the page's language). */
  typeLabel: string;
  /** ISO date: the item's creation day (R2: every card shows its date, projects included). */
  date?: string;
  /** The date is an estimate: month and year only. */
  approx?: boolean;
  summary?: string;
  /** The file tab of the developer and together looks. */
  tab?: string;
  /** Read-only view count of one item (rendered by ViewCount in the browser; nothing when views are off). */
  views?: { mode: Mode; slug: string };
  /** Above the title: e.g. the part mark of a series. */
  mark?: ReactNode;
  /** After the views: the sample and draft tags. */
  tags?: ReactNode;
  headingLevel?: 2 | 3;
  /** Load the cover eagerly (the first card above the fold). */
  priority?: boolean;
  /** The page's language, for the date and the view count (default: the look's mode). */
  locale?: Locale;
  /** The language of the item's own text (its title and summary), when it can differ from the page's. */
  contentLang?: Locale;
}

export default function Card({ look, href, title, cover, typeLabel, date, approx, summary, tab, views, mark, tags, headingLevel = 3, priority = false, locale, contentLang }: CardProps) {
  const lang = locale ?? localeOfMode(look);
  // An item in another language than its page (a Hebrew item on the English developer pages) says so on its own text.
  const own = contentLang ? langAttrs(contentLang, lang) : {};
  const H = `h${headingLevel}` as "h2" | "h3";
  const day = date ? readerDate(date, approx, lang) : undefined;
  return (
    <article className="card" data-look={look}>
      {tab && look === "developer" ? (  // r6 G22: no file tab on the together look
        <p className="card-tab" aria-hidden="true">
          <span dir="ltr">{tab}</span>
        </p>
      ) : null}
      <div className="card-cover" aria-hidden="true">
        <ImageSlot item={cover} priority={priority} />
      </div>
      <div className="card-body">
        {mark ? <div className="card-mark">{mark}</div> : null}
        <p className="card-meta">
          <span className="card-type">{typeLabel}</span>
          {day ? <time dateTime={day.dateTime}>{day.text}</time> : null}
        </p>
        <H className="card-title" {...own}>
          <TransitionLink href={href}>{title}</TransitionLink>
        </H>
        {summary ? <p className="card-summary" {...own}>{summary}</p> : null}
        <p className="card-foot">
          {views ? <ViewCount mode={views.mode} slug={views.slug} locale={lang} /> : null}
          {tags}
        </p>
      </div>
    </article>
  );
}

/** The one-line summary: the item's own summary; else an article's abstract; else the opening of its own text (as
 * the philosopher masthead does). Never written for it. The card clamps it to two lines. */
export const cardSummary = (item: Pick<Item, "summary" | "type" | "abstract" | "body" | "title">): string | undefined =>
  item.summary || (item.type === "article" && item.abstract) || opening(item) || undefined;

/** Letters and digits only (niqqud, punctuation and markdown escapes dropped), to recognise a repeated title. */
const bare = (s: string) => s.replace(/[\u0591-\u05C7]/g, "").replace(/[^\p{L}\p{N}]+/gu, "");

/** The opening of the body, without a first line that only repeats the title, and without markdown escapes. */
function opening(item: Pick<Item, "body" | "title">): string {
  const lines = (item.body ?? "").split("\n");
  const title = bare(item.title ?? "");
  while (lines.length && (!lines[0].trim() || (title && bare(lines[0]) === title))) lines.shift();
  return openingLines(lines.join("\n"), 200).replace(/\\([!-/:-@[-`{-~])/g, "$1"); // markdown escapes: any ASCII punctuation
}

/** The card props of one item: its cover, type, date, summary, views and tags. */
export function itemCard(item: Item, look: CardLook, typeLabel: string, locale?: Locale): CardProps {
  const lang = locale ?? localeOfMode(look);
  return {
    look,
    href: itemPath(item),
    title: item.title,
    cover: item,
    typeLabel,
    // every card shows the day the piece was created, the day the lists are ordered by
    date: createdOf(item),
    approx: item.createdApprox,
    summary: cardSummary(item),
    locale: lang,
    contentLang: item.lang,
    views: { mode: item.mode, slug: item.slug },
    tags: (
      <>
        {item.sample ? <SampleTag locale={lang} /> : null}
        <DraftTag item={item} locale={lang} />
      </>
    ),
  };
}
