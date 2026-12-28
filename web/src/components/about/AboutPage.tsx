import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { GuideHint, ModeFigure } from "@/components/guide/Guide";
import { LOCALE } from "@/i18n/routing";
import "@/styles/about.css";

// The about page (r8 A1): one person in whom both sides meet. The head carries the together guide and a short opening
// (content/pages/about.he.md); then what I build and what I study side by side, a short path, and the side column
// with the portrait card, quick facts and links.
// Server component: all text is in the server HTML. The portrait is Yotam's own photo at card size (A1).
export default async function AboutPage({ title, summary, html }: { title: string; summary?: string; html: string }) {
  const t = await getTranslations({ locale: LOCALE, namespace: "about" });
  // The two sides and the path are data under messages "about.sides" / "about.path.items": add an entry, the page grows.
  const sides = Object.keys(t.raw("sides") as object);
  const steps = Object.keys(t.raw("path.items") as object);
  const facts = ["name", "work", "study", "build"] as const;
  return (
    <div className="about">
      <header className="about-head">
        <div className="about-head-text">
          <h1>{title}</h1>
          {summary ? <p className="about-lead">{summary}</p> : null}
          <GuideHint id="about" place="about" text={t("greeting")} />
        </div>
        <ModeFigure mode="together" priority className="about-guide" />
      </header>
      <div className="about-grid">
        <div className="about-main">
          <div className="about-open prose" dangerouslySetInnerHTML={{ __html: html }} />
          <section className="about-sides" aria-labelledby="about-sides">
            <h2 id="about-sides">{t("sidesTitle")}</h2>
            <div className="about-sides-grid">
              {sides.map((id) => (
                <article key={id} className="about-side-card" data-mode={id}>
                  <h3>{t(`sides.${id}.title`)}</h3>
                  <p>{t(`sides.${id}.fact`)}</p>
                  <Link href={t(`sides.${id}.href`)}>{t(`sides.${id}.link`)}</Link>
                </article>
              ))}
            </div>
            <p className="about-bridge">
              {t("bridge")} <Link href="/together/">{t("bridgeLink")}</Link>
            </p>
          </section>
          <section className="about-path" aria-labelledby="about-path">
            <h2 id="about-path">{t("pathTitle")}</h2>
            <ol>
              {steps.map((id) => (
                <li key={id}>
                  <span className="about-when">{t(`path.items.${id}.when`)}</span>
                  <span>{t(`path.items.${id}.text`)}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <aside className="about-side">
          <figure className="about-portrait">
            <img src="/media/me/yotam.webp" alt={t("photoAlt")} width={600} height={750} loading="eager" decoding="async" fetchPriority="high" />
          </figure>
          <section className="about-card" aria-labelledby="about-facts">
            <h2 id="about-facts">{t("factsTitle")}</h2>
            <ul>
              {facts.map((k) => (
                <li key={k}>{t(`facts.${k}`)}</li>
              ))}
            </ul>
          </section>
          <section className="about-card" aria-labelledby="about-links">
            <h2 id="about-links">{t("linksTitle")}</h2>
            <ul>
              <li>
                <Link className="about-cv" href="/developer/cv/">
                  {t("cv")}
                </Link>
                <span className="about-note">{t("cvNote")}</span>
              </li>
              <li><Link href="/developer/">{t("developer")}</Link></li>
              <li><Link href="/philosopher/">{t("philosopher")}</Link></li>
              <li><Link href="/together/">{t("together")}</Link></li>
              <li><a href="https://github.com/yodem" rel="noopener noreferrer"><span lang="en" dir="ltr">{t("github")}</span></a></li>
              <li><Link href="/contact/">{t("contact")}</Link></li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
