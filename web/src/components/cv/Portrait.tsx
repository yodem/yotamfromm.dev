import { CV_COPY } from "./copy";

// Yotam's one photo (r6 G20): his original portrait, only resized, cropped to 4:5 and compressed (EXIF/GPS
// stripped). It is the only image of him on the site; no generated likeness exists. Use it on the about page and
// wherever the site introduces him ("sm" for a small "who" portrait).
export const PORTRAIT_SRC = "/media/me/yotam.webp";

export default function Portrait({ size = "md", priority = false, className }: { size?: "sm" | "md"; priority?: boolean; className?: string }) {
  return (
    <img
      className={["cv-portrait", `cv-portrait-${size}`, className].filter(Boolean).join(" ")}
      src={PORTRAIT_SRC}
      alt={CV_COPY.portraitAlt}
      width={600}
      height={750}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
    />
  );
}
