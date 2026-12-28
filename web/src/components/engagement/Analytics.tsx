// <Analytics /> (spec P7): mount once per root layout (after the footer). Renders nothing at all unless the build has
// a GA4 id in NEXT_PUBLIC_GA_ID; with one, the client half asks for consent before anything from Google loads.
import { configuredGaId } from "./AnalyticsCore";
import { AnalyticsClient } from "./AnalyticsClient";

export function Analytics({ locale = "he" }: { locale?: "he" | "en" }) {
  const gaId = configuredGaId();
  return gaId ? <AnalyticsClient gaId={gaId} locale={locale} /> : null;
}

export default Analytics;
