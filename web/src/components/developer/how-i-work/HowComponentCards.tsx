import { getTranslations } from "next-intl/server";
import AppLink from "@/components/AppLink";
import { readingMinutes } from "@/lib/paths";
import { componentCount, loadHowComponents } from "./components";
import "./how-i-work.css";

// One card per component on /developer/how-i-work/ (r10 H8, R-SS-28): title, one line, how many practices, the link.
// The cards come from content/how-i-work/components/*.json; nothing is listed here.
export default async function HowComponentCards() {
  const t = await getTranslations({ locale: "en", namespace: "howIWork" });
  const all = loadHowComponents();
  if (!all.length) return null;
  return (
    <section className="how" aria-labelledby="hiw-cards-h">
      <h2 className="how-group-title" id="hiw-cards-h">
        {t("cardsTitle")}
      </h2>
      <p className="how-lead">{t("cardsLead")}</p>
      <ul className="hiw-cards">
        {all.map((c) => (
          <li key={c.slug} className="hiw-card" data-component={c.slug}>
            <h3 className="hiw-card-title" dir="auto">
              <AppLink href={`/developer/how-i-work/${c.slug}/`} className="hiw-card-link">
                {c.title}
              </AppLink>
            </h3>
            <p className="hiw-card-line" dir="auto">{c.summary}</p>
            <p className="hiw-card-count">
              {c.kind === "tools"
                ? t("toolsCount", { count: componentCount(c) })
                : c.practices.length
                  ? t("practicesCount", { count: componentCount(c) })
                  : t("readMinutes", { count: readingMinutes(c.body ?? "") })}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
