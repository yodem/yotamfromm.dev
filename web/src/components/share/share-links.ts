// Plain share URLs for one page (2026-11-03): no third-party scripts, no tracking pixels, nothing loaded until the
// reader clicks. The page URL is the canonical one (site origin + item path), never the current location, so no query
// string or session data can leak into a shared link.
export type ShareNetwork = "whatsapp" | "facebook" | "linkedin" | "x" | "telegram" | "email";

export const SHARE_NETWORKS: readonly ShareNetwork[] = ["whatsapp", "facebook", "linkedin", "x", "telegram", "email"];

export function shareHref(network: ShareNetwork, url: string, title: string): string {
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  switch (network) {
    case "whatsapp":
      return `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`;
    case "facebook":
      return `https://www.facebook.com/sharer/sharer.php?u=${u}`;
    case "linkedin":
      return `https://www.linkedin.com/sharing/share-offsite/?url=${u}`;
    case "x":
      return `https://x.com/intent/post?text=${t}&url=${u}`;
    case "telegram":
      return `https://t.me/share/url?url=${u}&text=${t}`;
    case "email":
      return `mailto:?subject=${t}&body=${encodeURIComponent(`${title}\n${url}`)}`;
  }
}
