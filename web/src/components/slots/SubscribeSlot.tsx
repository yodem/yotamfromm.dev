import { getTranslations } from "next-intl/server";
import { SubscribeForm } from "@/components/engagement/SubscribeForm";
import { LOCALE, type Locale } from "@/i18n/routing";

// The one newsletter ("הניוזלטר של יותם": one list, one weekly digest of everything new). Phase 3's SubscribeForm
// validates on blur and posts with fetch; without JavaScript it posts natively to /api/newsletter/subscribe/, which
// answers with a 303 back to `returnTo` + #subscribe-<outcome>, and the matching note below shows through :target
// (slots.css). One slot per page, so the outcome ids are unique.
const OUTCOMES = ["sent", "invalid", "rate-limited", "unavailable"] as const;
const OUTCOME_KEY = {
  sent: "subscribeSent",
  invalid: "subscribeInvalid",
  "rate-limited": "subscribeRateLimited",
  unavailable: "subscribeUnavailable",
} as const;

export default async function SubscribeSlot({
  place,
  returnTo = "/",
  locale = LOCALE,
}: {
  /** The page's language (default Hebrew). */
  locale?: Locale;
  place: "home" | "mode-home" | "end-of-reading";
  /** Same-site path the no-JavaScript post returns to. */
  returnTo?: string;
}) {
  const t = await getTranslations({ locale, namespace: "slots" });
  return (
    <div className="slot slot-subscribe" id={place === "end-of-reading" ? "subscribe" : undefined} data-slot="subscribe" data-place={place}>
      <SubscribeForm returnTo={returnTo} heading={t("subscribe")} locale={locale} />
      {OUTCOMES.map((o) => (
        <p key={o} id={`subscribe-${o}`} className="subscribe-outcome" data-outcome={o} tabIndex={-1} role="status">
          {t(OUTCOME_KEY[o])}
        </p>
      ))}
    </div>
  );
}
