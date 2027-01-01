"use client";

// Vercel Web Analytics and Speed Insights, without the address's fragment: the words of a search live there.
// A client component because a server component (RootShell) cannot pass beforeSend, a function.
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { useEffect } from "react";
import { guardTransport, withoutFragment } from "./AnalyticsCore";

export const beforeSend = <E extends { url: string }>(event: E): E => ({ ...event, url: withoutFragment(event.url) });

export default function VercelInsights() {
  // For whatever the hosted scripts send besides `url`. Their tags are added here and run later.
  useEffect(() => guardTransport(window), []);
  return (
    <>
      <Analytics beforeSend={beforeSend} />
      <SpeedInsights beforeSend={beforeSend} />
    </>
  );
}
