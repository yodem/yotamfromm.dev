import type { GatheredSource } from "@/lib/research/types";
import { aiT } from "./copy";

/** Only http(s) links are rendered as links; anything else is plain text. */
const safeHref = (u: string | null): string | null => (u && /^https?:\/\//i.test(u) ? u : null);

/** The sources research gathered (sources.json): kind, title, ref, date, summary, verified quote count. */
export default function SourcesList({ sources }: { sources: readonly GatheredSource[] }) {
  return (
    <ul className="ai-sources">
      {sources.map((s) => {
        const href = safeHref(s.url);
        return (
          <li key={s.id}>
            <span className="ai-kind">{aiT(`topics.kinds.${["trove", "sefaria", "web", "repo"].includes(s.kind) ? s.kind : "web"}`)}</span>
            {href ? (
              <a href={href} rel="noopener noreferrer nofollow" target="_blank" dir="auto">
                {s.title || s.ref}
              </a>
            ) : (
              <bdi>{s.title || s.ref}</bdi>
            )}
            <p className="admin-hint">
              <bdi dir="ltr">{s.ref}</bdi>
              {s.date ? ` · ${s.date}` : ""}
              {s.quotes?.length ? ` · ${aiT("topics.quotes", { n: s.quotes.length })}` : ""}
            </p>
            {s.summary ? (
              <p dir="auto" className="ai-intro">
                {s.summary}
              </p>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
