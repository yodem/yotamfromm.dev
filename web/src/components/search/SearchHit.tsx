// One result. Titles and passages are text nodes with <mark> around the matches, never markup from a file.
import AppLink from "@/components/AppLink";
import { dirOf, type Locale } from "@/i18n/routing";
import { readerDate } from "@/lib/created";
import { splitHits, type Hit, type Range } from "@/lib/search/engine";

const marked = (text: string, ranges: Range[]) => splitHits(text, ranges).map((p, i) => (p.hit ? <mark key={i}>{p.text}</mark> : p.text));

/** A passage runs in the direction of most of its letters: Hebrew posts quote English, and the reverse. */
export function flowOf(text: string): { lang: Locale; dir: "rtl" | "ltr" } {
  const he = text.match(/[א-ת]/g)?.length ?? 0;
  const latin = text.match(/[a-z]/gi)?.length ?? 0;
  const lang = he >= latin ? "he" : "en";
  return { lang, dir: dirOf(lang) };
}

export default function SearchHit({ hit, locale, type, places }: { hit: Hit; locale: Locale; type: string; places?: string }) {
  const { piece, passage } = hit;
  const date = readerDate(piece.created, piece.approx, locale);
  return (
    <li className="hit" lang={piece.lang} dir={dirOf(piece.lang)}>
      <div className="hit-cover" aria-hidden="true">
        {piece.cover ? <img src={piece.cover} alt="" loading="lazy" /> : null}
      </div>
      <div className="hit-words">
        <h3 className="hit-title">
          <AppLink href={piece.url}>{marked(piece.title, hit.titleRanges)}</AppLink>
        </h3>
        <p className="hit-text" {...flowOf(passage.text)}>
          {passage.cutStart ? "…" : null}
          {marked(passage.text, passage.ranges)}
          {passage.cutEnd ? "…" : null}
        </p>
        <p className="hit-meta" lang={locale} dir={dirOf(locale)}>
          <span className="card-type">{type}</span>
          <time dateTime={date.dateTime}>{date.text}</time>
          {hit.labels?.map((l) => (
            <bdi key={l.text} className="hit-label">
              {marked(l.text, l.ranges)}
            </bdi>
          ))}
          {places ? <span>{places}</span> : null}
        </p>
      </div>
    </li>
  );
}
