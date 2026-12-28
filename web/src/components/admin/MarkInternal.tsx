"use client";

// Marks this browser as Yotam's own: GA4 events from it carry traffic_type=internal. Rendered by AdminNav, which
// every admin page renders only after adminPage() passed, so a 403/404 view never sets the flag.
import { useEffect } from "react";
import { markInternal } from "@/lib/analytics/ga-events";

export default function MarkInternal() {
  useEffect(() => {
    try {
      markInternal(window.localStorage);
    } catch {
      /* storage blocked */
    }
  }, []);
  return null;
}
