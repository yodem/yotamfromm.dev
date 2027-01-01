"use client";

// Vercel Web Analytics and Speed Insights, without the address's fragment. The words of a search are not kept in the
// address (lib/search/address); an address that arrives with them holds them for a moment.
// A client component because a server component (RootShell) cannot pass beforeSend, a function.
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { withoutFragment } from "./AnalyticsCore";

export const beforeSend = <E extends { url: string }>(event: E): E => ({ ...event, url: withoutFragment(event.url) });

export default function VercelInsights() {
  return (
    <>
      <Analytics beforeSend={beforeSend} />
      <SpeedInsights beforeSend={beforeSend} />
    </>
  );
}
