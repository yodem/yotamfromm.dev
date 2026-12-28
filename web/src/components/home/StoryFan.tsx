import { getTranslations } from "next-intl/server";
import ImageSlot from "@/components/slots/ImageSlot";
import { LOCALE } from "@/i18n/routing";
import { getPublished } from "@/lib/items";
import { itemPath } from "@/lib/routes";
import { TYPES } from "@/lib/schema";
import { FAN_SIZE, type HOME_MODES } from "./config";
import { newestItems } from "./sample";

type HomeMode = (typeof HOME_MODES)[number];

/**
 * The fan beside a story chapter (wide screens only, from 80rem; home.css hides it below): the mode's newest published
 * pieces as a deck of cards, each a link to its item (cover thumbnail, type, title), under one line that counts what
 * the mode holds (published, no samples), by type. The deck opens into a fan as the chapter scrolls in (a CSS
 * scroll-driven animation, only where it exists and motion is welcome); otherwise it rests open. Everything comes from
 * the content loader: a new piece changes the fan and the count with no edit here. A server component.
 */
export default async function StoryFan({ mode }: { mode: HomeMode }) {
  const t = await getTranslations({ locale: LOCALE, namespace: "home" });
  const ta = await getTranslations({ locale: LOCALE, namespace: "agents" });
  const published = getPublished({ mode }).filter((i) => !i.sample);
  const items = newestItems(mode, published, FAN_SIZE);
  if (!items.length) return null;
  const parts = TYPES.map((ty) => [ty, published.filter((i) => i.type === ty).length] as const).filter(([, n]) => n > 0);
  return (
    <div className="home-fan" data-fan={mode}>
      <p className="home-fan-count">
        <span className="home-fan-total">{t("fan.total", { count: published.length })}</span>
        {parts.length > 1 ? <span className="home-fan-parts">{parts.map(([ty, n]) => t(`fan.types.${ty}`, { count: n })).join(" · ")}</span> : null}
      </p>
      <ul className="home-fan-cards" aria-label={t("fan.label", { mode: t(`doors.${mode}.title`) })}>
        {items.map((i, n) => (
          <li key={`${i.mode}/${i.slug}`} className="home-fan-card" style={{ "--i": n } as React.CSSProperties}>
            <a className="home-fan-link" href={itemPath(i)} data-fan-link="">
              <span className="home-fan-thumb" aria-hidden="true">
                <ImageSlot item={i} />
              </span>
              <span className="home-fan-text">
                <span className="home-fan-type">{ta(`types.${i.type}`)}</span>
                <span className="home-fan-title" lang={i.lang} dir="auto">
                  {i.title}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
