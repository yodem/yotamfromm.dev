import { getTranslations } from "next-intl/server";
import AppLink from "@/components/AppLink";
import ImageSlot from "@/components/slots/ImageSlot";
import { DraftTag, SampleTag } from "@/components/ui";
import { LOCALE } from "@/i18n/routing";
import { formatDate, readingMinutes } from "@/lib/paths";
import { itemPath } from "@/lib/routes";
import type { Item } from "@/lib/schema";
import Band from "./Band";
import { openingLines } from "./body";
import ViewCount from "@/components/engagement/ViewCount";

// The Philosopher masthead: the rose book-cloth band carries the section's name and, right under it, the newest
// piece (Yotam: recents first). Image, title, the opening lines, type and reading time, and exactly one link.
// Signature moment: the image is uncovered once on first paint (.ph-reveal, transform only, reduced-motion safe).
export default async function Masthead({ lead }: { lead?: Item }) {
  const t = await getTranslations({ locale: LOCALE, namespace: "philosopher" });
  const c = await getTranslations({ locale: LOCALE, namespace: "content" });
  return (
    <Band as="section" className="ph-masthead" aria-labelledby="ph-title">
      <div className="ph-masthead-name">
        <h1 id="ph-title">{t("title")}</h1>
        <p className="ph-masthead-line">{t("metaDescription")}</p>
      </div>
      {lead ? (
        <article className="ph-newest" aria-labelledby="ph-newest-title">
          <div className="ph-newest-figure ph-reveal">
            <ImageSlot item={lead} priority />
          </div>
          <div className="ph-newest-text">
            <h2 className="ph-newest-title" id="ph-newest-title">
              {lead.title}
            </h2>
            <p className="ph-newest-opening">{lead.type === "article" && lead.abstract ? lead.abstract : openingLines(lead.body) || lead.summary}</p>
            <p className="ph-newest-meta">
              <span className="read-type">{c(`type.${lead.type}`)}</span>
              <time dateTime={lead.publishedAt}>{formatDate(lead.publishedAt)}</time>
              <span>{c("readingTime", { count: readingMinutes(lead.body) })}</span>
              <ViewCount mode={lead.mode} slug={lead.slug} />
              {lead.sample ? <SampleTag /> : null}
              <DraftTag item={lead} />
            </p>
            <p>
              <AppLink href={itemPath(lead)} className="btn ph-cta" aria-describedby="ph-newest-title">
                {t("readNewest")}
                <svg className="ph-cta-arrow" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                  <path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </AppLink>
            </p>
          </div>
        </article>
      ) : null}
    </Band>
  );
}
