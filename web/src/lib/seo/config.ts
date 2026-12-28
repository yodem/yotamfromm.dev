// SEO/GEO configuration (r7 O4, O12): which crawlers are named in robots.txt. Pure data, no I/O.

/** Search and user-action bots: always allowed. Names checked against the vendors' docs (see docs/setup/search-console.md). */
export const SEARCH_BOTS = [
  "Googlebot",
  "Bingbot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "PerplexityBot",
  "Perplexity-User",
  "Claude-SearchBot",
  "Claude-User",
] as const;

/** Training-data crawlers: allowed or disallowed together by the AI_TRAINING flag. */
export const TRAINING_BOTS = ["GPTBot", "ClaudeBot", "Google-Extended", "CCBot", "Applebot-Extended"] as const;

/** AI_TRAINING=0|false|no|off|disallow turns training crawlers away. Default: allow (Yotam decides, see the docs). */
export function aiTrainingAllowed(env: Record<string, string | undefined> = process.env): boolean {
  const v = (env.AI_TRAINING ?? "").trim().toLowerCase();
  return !["0", "false", "no", "off", "disallow", "block"].includes(v);
}

/** Paths no crawler should fetch: the admin, the API and the local draft-preview routes. */
export const DISALLOWED_PATHS = ["/admin", "/api", "/preview-media"] as const;

/** Entity facts, identical everywhere (O11). The English spelling is the Person's alternateName. */
export const PERSON = {
  name: "יותם פרום",
  alternateName: "Yotam Fromm",
  photo: "/media/me/yotam.webp",
  github: "https://github.com/yodem",
  /** The current role, word for word as on the CV and the employer line (messages cv.currentRole). */
  jobTitle: "מהנדס Full Stack בספריא",
  /** The same role in English, for the English (developer) pages. */
  jobTitleEn: "Full Stack Engineer at Sefaria",
} as const;

/** Shown on a post whose draft the pipeline wrote (frontmatter aiAssisted: true). Same text as messages seo.aiAssisted. */
export const AI_ASSISTED_LABEL = "נכתב בסיוע AI ונערך על ידי יותם";
export const isAiAssisted = (item: { aiAssisted?: unknown }): boolean => item.aiAssisted === true;
