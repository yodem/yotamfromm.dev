"use client";

// "Change my choice" (spec P7): withdrawing consent is as easy as giving it. Reopens the banner; renders nothing
// when analytics is off (pass the build's id from the server: <ConsentSettings enabled={configuredGaId() != null} />).
import { CONSENT_OPEN_EVENT } from "./AnalyticsCore";

export function ConsentSettings({ enabled }: { enabled: boolean }) {
  if (!enabled) return null;
  return (
    <button type="button" className="btn consent-settings" onClick={() => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))}>
      שינוי הבחירה לגבי Google Analytics
    </button>
  );
}

export default ConsentSettings;
