// The site mark (r8 G2, R-VI-17): the same icon as the browser tab and the install icons. It is the one source file
// public/icon.svg (scripts/images/icon.mjs renders the PNGs from it), shown here as a decorative image next to the name.
// The header places it; the name beside it is the accessible text, so the image has an empty alt.
export const SITE_MARK_SRC = "/icon.svg";

export default function SiteMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a 548-byte SVG; next/image would add nothing
    <img className={className} src={SITE_MARK_SRC} alt="" width={size} height={size} decoding="async" aria-hidden="true" />
  );
}
