// Network icons for the share menu (2026-11-03). Brand glyphs from simple-icons (CC0-1.0), imported by name so only
// these paths reach the bundle. simple-icons no longer ships LinkedIn (brand request), so that one is a plain drawn
// "in" mark; email is a generic envelope. All are monochrome (currentColor) so each scene's colours apply.
import { siFacebook, siTelegram, siWhatsapp, siX } from "simple-icons";
import type { ShareNetwork } from "./share-links";

const BRAND: Partial<Record<ShareNetwork, string>> = {
  whatsapp: siWhatsapp.path,
  facebook: siFacebook.path,
  x: siX.path,
  telegram: siTelegram.path,
};

export function ShareIcon({ network }: { network: ShareNetwork }) {
  const path = BRAND[network];
  if (path) {
    return (
      <svg className="share-net-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d={path} fill="currentColor" />
      </svg>
    );
  }
  if (network === "linkedin") {
    return (
      <svg className="share-net-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <rect x="2" y="2" width="20" height="20" rx="3" fill="currentColor" />
        <g fill="var(--raised)">
          <rect x="6" y="10" width="2.6" height="8" />
          <circle cx="7.3" cy="6.9" r="1.5" />
          <path d="M10.6 10h2.5v1.1c.5-.8 1.5-1.3 2.7-1.3 2 0 3.2 1.2 3.2 3.6V18h-2.6v-4.2c0-1.1-.5-1.7-1.4-1.7-1 0-1.8.7-1.8 1.9V18h-2.6z" />
        </g>
      </svg>
    );
  }
  return (
    <svg className="share-net-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3.5 6.5 8.5 6.5 8.5-6.5" />
    </svg>
  );
}
