import { getTranslations } from "next-intl/server";
import AppLink from "@/components/AppLink";
import { formatDate } from "@/lib/paths";
import { loadHowIWork, PRINCIPLE_DEEP_DIVE } from "./howIWork";
import "./developer-ui.css";

// "How I work" (r8 D6; R-SS-24): the developer home's section (the principles, then the way into the full page) and,
// with `full`, the page's own body (the principles, then every tool from the generated list, grouped, then the
// date it was generated). All of it comes from content/how-i-work.json; nothing is listed here.
export default async function HowIWorkSection({ full = false, tools = false, headingLevel = 2 }: { full?: boolean; tools?: boolean; headingLevel?: 2 | 3 }) {
  const locale = "en" as const; // the developer section
  const t = await getTranslations({ locale, namespace: "developer" });
  const data = loadHowIWork();
  const H = `h${headingLevel}` as "h2" | "h3";
  const Sub = `h${headingLevel + 1}` as "h3" | "h4";
  if (!data.principles.length && !data.groups.length) return null;
  // r10 H8: `tools` is the tools component's page (the generated list and its date); `full` is now the principles page body.
  const body = full || tools;
  return (
    <section className="how" aria-labelledby={body ? undefined : "how-h"} aria-label={body ? t("how.title") : undefined}>
      {body ? null : (
        <div className="cards-section-head">
          <H className="section-title" id="how-h">
            {t("how.title")}
          </H>
          <AppLink href="/developer/how-i-work/" className="cards-more">
            {t("how.all")}
          </AppLink>
        </div>
      )}
      {full && !tools && data.principles.length ? (
        <h2 className="how-group-title" id="how-principles-h">
          {t("how.principlesTitle")}
        </h2>
      ) : null}
      {!tools && data.principles.length ? (
        <div className={body ? undefined : "how-board"}>
          {body ? null : (
            <div className="how-intro">
              <p className="how-lead">{t("how.lead")}</p>
              <p className="how-deep">{t("how.deepDive")}</p>
            </div>
          )}
          <ol className="how-principles" aria-labelledby={full ? "how-principles-h" : undefined}>
            {data.principles.map((p) => (
              <li key={p.id} className="how-principle">
                <Sub className="how-principle-title" dir="auto">{p.title}</Sub>
                <p dir="auto">{p.text}</p>
                {!body && PRINCIPLE_DEEP_DIVE[p.id] ? (
                  <p className="how-principle-cta">
                    <AppLink href={`/developer/how-i-work/${PRINCIPLE_DEEP_DIVE[p.id]}/`} className="btn">
                      {t("how.digDeeper")}
                      <span className="visually-hidden">: {p.title}</span>
                    </AppLink>
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      ) : null}
      {tools
        ? data.groups.map((g) => (
            <section key={g.id} className="how-group" aria-labelledby={`how-g-${g.id}`}>
              <h2 className="how-group-title" id={`how-g-${g.id}`} dir="auto">
                {g.title}
              </h2>
              <ul className="how-tools">
                {g.items.map((i) => (
                  <li key={i.id} className="how-tool">
                    <h3 className="how-tool-name" dir="ltr">
                      {i.link ? (
                        <a href={i.link} rel="noopener noreferrer">
                          {i.title}
                        </a>
                      ) : (
                        i.title
                      )}
                    </h3>
                    <p className="how-tool-kind">{t(`how.kind.${i.kind}`)}</p>
                    <p className="how-tool-how" title={i.description || undefined} dir="auto">
                      {i.how}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ))
        : null}
      {tools && data.generatedAt ? (
        <p className="how-updated">
          {t("how.updated")} <time dateTime={data.generatedAt}>{formatDate(data.generatedAt, locale)}</time>. {t("how.regenerates")}
        </p>
      ) : null}
    </section>
  );
}
