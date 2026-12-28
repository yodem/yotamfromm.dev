import { getTranslations } from "next-intl/server";
import AppLink from "@/components/AppLink";
import ImageSlot from "@/components/slots/ImageSlot";
import { DraftTag } from "@/components/ui";
import { langAttrs } from "@/i18n/routing";
import { itemPath } from "@/lib/routes";
import type { Item } from "@/lib/schema";
import { outcomeOf } from "./data";
import "./developer-ui.css";

// The developer home's project list (r8 D2; R-AP-02): a plain grid of links, no tree and no tabs. Each entry is a card:
// the cover (when the project has one), the project's title, one line (the summary), a status badge when the project
// has an outcome, and one click opens it. r14 (reader): it was a list of `name.md` file names, "too list-like" and
// "intimidating"; it now shows the title in the heading font and a picture, like the other cards. A project without a
// cover has no empty box: the card is the title, the summary and the badge.
// The badge reads the front matter `outcome` (shipped, active, paused, failed); a project without one has no badge.
export default async function ProjectList({ items, label }: { items: Item[]; label: string }) {
  const t = await getTranslations({ locale: "en", namespace: "developer" });
  return (
    <ul className="proj-list" aria-label={label}>
      {items.map((p) => {
        const outcome = outcomeOf(p);
        return (
          <li key={p.slug} className="proj-item">
            {p.image?.src ? (
              <div className="proj-cover" aria-hidden="true">
                <ImageSlot item={p} />
              </div>
            ) : null}
            <AppLink href={itemPath(p)} className="proj-link">
              <span className="proj-name" {...langAttrs(p.lang, "en")}>{p.title}</span>
              {p.summary ? <span className="proj-line" {...langAttrs(p.lang, "en")}>{p.summary}</span> : null}
            </AppLink>
            <span className="proj-meta">
              {outcome ? (
                <span className="proj-badge" data-outcome={outcome}>
                  {t(`ui.outcome.${outcome}`)}
                </span>
              ) : null}
              <DraftTag item={p} locale="en" />
            </span>
          </li>
        );
      })}
    </ul>
  );
}
