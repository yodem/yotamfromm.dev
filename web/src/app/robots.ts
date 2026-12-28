import type { MetadataRoute } from "next";
import { aiTrainingAllowed, DISALLOWED_PATHS, SEARCH_BOTS, TRAINING_BOTS } from "@/lib/seo/config";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-static";

// r7 O4. Search and user-action bots are always allowed. Training bots follow the AI_TRAINING flag (default allow;
// AI_TRAINING=0 turns them away). /admin, /api and the draft-preview routes are closed to everyone. The sitemap is
// referenced; /llms.txt is announced in docs and in the Link header (robots.txt has no comment support in this API).
export default function robots(): MetadataRoute.Robots {
  const disallow = [...DISALLOWED_PATHS];
  const training = aiTrainingAllowed();
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      { userAgent: [...SEARCH_BOTS], allow: "/", disallow },
      { userAgent: [...TRAINING_BOTS], ...(training ? { allow: "/", disallow } : { disallow: "/" }) },
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
    host: siteUrl(),
  };
}
