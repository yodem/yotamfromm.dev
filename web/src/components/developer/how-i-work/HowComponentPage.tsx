import { getTranslations } from "next-intl/server";
import AppLink from "@/components/AppLink";
import HowReadBody from "./HowReadBody";
import HowIWorkSection from "../HowIWorkSection";
import { nextComponent, loadHowComponents, type HowComponent } from "./components";
import "./how-i-work.css";

// The full page of one component (r10 H8): its practices as sections (the practice, why, examples), the Trove source
// named at the end, then the way to the next component. The tools component shows the generated list instead.
export default async function HowComponentPage({ component }: { component: HowComponent }) {
  const t = await getTranslations({ locale: "en", namespace: "howIWork" });
  const next = nextComponent(loadHowComponents(), component.slug);
  const rest = (
    <>
      {component.kind === "tools" ? (
        <>
          <p className="how-lead">{t("toolsLead")}</p>
          <HowIWorkSection tools headingLevel={2} />
        </>
      ) : component.practices.length ? (
        <ol className="hiw-practices" aria-label={t("practicesTitle")}>
          {component.practices.map((p) => (
            <li key={p.id} className="hiw-practice" id={p.id}>
              <h2 className="hiw-practice-title" dir="auto">{p.title}</h2>
              <p className="hiw-label">{t("whyLabel")}</p>
              <p dir="auto">{p.why}</p>
              {p.examples.length ? (
                <>
                  <p className="hiw-label">{t("examplesLabel")}</p>
                  <ul className="hiw-examples" dir="auto">
                    {p.examples.map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                </>
              ) : null}
            </li>
          ))}
        </ol>
      ) : null}
      {component.source ? (
        <section className="hiw-source" aria-labelledby="hiw-source-h">
          <h2 id="hiw-source-h">{t("sourceTitle")}</h2>
          <p>{t("sourceBook", { book: component.source.bookTitle })}</p>
          <ul dir="auto">
            {component.source.pages.map((p) => (
              <li key={p.page}>{t("sourcePage", { title: p.title, page: p.page })}</li>
            ))}
          </ul>
        </section>
      ) : null}
      <nav className="hiw-nav" aria-label={t("cardsTitle")}>
        {next ? <AppLink href={`/developer/how-i-work/${next.slug}/`}>{t("next", { title: next.title })}</AppLink> : null}
        <AppLink href="/developer/how-i-work/">{t("back")}</AppLink>
      </nav>
    </>
  );
  // a component with a Markdown body reads like a developer post; the rest of the page follows the article
  if (component.body) {
    return (
      <HowReadBody title={component.title} summary={component.summary} markdown={component.body} slug={component.slug}>
        <div className="hiw-after">{rest}</div>
      </HowReadBody>
    );
  }
  return rest;
}
