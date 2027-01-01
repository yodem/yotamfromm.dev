// The server half of a search page, one for both languages: the head, the words of the page, the topics of each part
// (its most used tags) and what a reader without JavaScript gets.
import { copyOf } from "@/i18n/he";
import type { Locale } from "@/i18n/routing";
import { getPublished } from "@/lib/items";
import { modeTagPath } from "@/lib/routes";
import type { Mode } from "@/lib/search/engine";
import SearchPage from "./SearchPage";
import { nameAttrs, type Part } from "./SidePanel";

const TOPICS = 7;

/** The order follows the home picture in both languages: philosopher on the right, developer on the left. */
const ORDER: Record<Locale, Mode[]> = { he: ["philosopher", "together", "developer"], en: ["developer", "together", "philosopher"] };

const INDEXES: Record<Mode, { href: string; key: "blog" | "projects" | "articles" }[]> = {
  developer: [{ href: "/developer/blog/", key: "blog" }, { href: "/developer/projects/", key: "projects" }],
  together: [{ href: "/together/posts/", key: "blog" }],
  philosopher: [{ href: "/philosopher/blog/", key: "blog" }, { href: "/philosopher/articles/", key: "articles" }],
};

function topicsOf(mode: Mode): string[] {
  const uses = new Map<string, number>();
  for (const item of getPublished()) if (item.mode === mode) for (const tag of item.tags) uses.set(tag, (uses.get(tag) ?? 0) + 1);
  return [...uses].sort((a, b) => b[1] - a[1]).slice(0, TOPICS).map(([tag]) => tag);
}

export default function SearchRoute({ locale }: { locale: Locale }) {
  const M = copyOf(locale);
  const S = M.search;
  // "יחד" and "פילוסוף" stay Hebrew names on the English page; "Developer" is English on the Hebrew one.
  const parts: Part[] = ORDER[locale].map((mode) => {
    const lang = mode === "developer" ? "en" : "he";
    return { mode, name: copyOf(lang === "en" ? locale : "he").modes[mode], ...(lang === locale ? {} : { lang }) };
  });
  const topics = { developer: topicsOf("developer"), together: topicsOf("together"), philosopher: topicsOf("philosopher") };
  return (
    <>
      <SearchPage
        locale={locale}
        labels={S}
        types={M.content.type}
        parts={parts}
        topics={topics}
        head={
          <>
            <h1 className="page-title">{S.title}</h1>
            <p className="lead">{S.lead}</p>
          </>
        }
      />
      <noscript>
        <style>{".search-live{display:none !important}"}</style>
        <div className="search-noscript">
          <p>{S.noScript}</p>
          {parts.map((p) => (
            <section key={p.mode}>
              <h2 {...nameAttrs(p)}>{p.name}</h2>
              <ul className="link-row">
                {INDEXES[p.mode].map((i) => (
                  <li key={i.href}>
                    <a href={i.href}>{M.nav[i.key]}</a>
                  </li>
                ))}
                {topics[p.mode].map((t) => (
                  <li key={t}>
                    <a href={modeTagPath(p.mode, t)}>
                      <bdi>{t}</bdi>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </noscript>
    </>
  );
}
