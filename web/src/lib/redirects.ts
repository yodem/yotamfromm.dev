// R3: the middle mode was renamed "בזה וגם מזה" → "יחד", and its URLs moved from /between to /together.
// Old links keep working through permanent (308) redirects; next.config.ts returns these from redirects().
// The old feed URL moves with them. Kept in its own module so a unit test can read it without loading the config.

export type PermanentRedirect = { source: string; destination: string; permanent: true };

/**
 * r12: the developer section is English, so its tags are English slugs (lowercase, hyphenated). Each old Hebrew tag
 * keeps working: /developer/tags/<hebrew>/ answers a permanent redirect to /developer/tags/<english>/. Two or three
 * Hebrew tags that meant the same thing share one English tag (study, studies and learning: "learning").
 * Hebrew tags the other modes use keep their own pages under /together/ and /philosopher/ (and /tags/).
 */
export const DEVELOPER_TAG_MAP: Record<string, string> = {
  "תוסף": "plugin",
  "מחקר": "research",
  "עברית": "hebrew",
  "מרובה-סוכנים": "multi-agent",
  "קוד-פתוח": "open-source",
  "לימוד": "learning",
  "לימודים": "learning",
  "למידה": "learning",
  "סקירת-קוד": "code-review",
  "זרימת-עבודה": "workflow",
  "ניסויים": "experiments",
  "עיצוב": "design",
  "שופט-עיוור": "blind-judge",
  "מגבלות-כלים": "tool-limits",
  "מעקות": "guardrails",
  "בדיקות": "testing",
  "שופט-מודל": "model-judge",
  "מבחנים-נסתרים": "hidden-tests",
  "מדידה": "measurement",
  "שופט-מוקלד": "typed-judge",
  "מצב-צל": "shadow-mode",
  "תלמוד": "talmud",
  "ציטוטים": "citations",
  "ניקוד": "niqqud",
  "ספרייה-לאומית": "national-library",
  "כישלון": "failure",
  "תזמור": "orchestration",
  "אבטחה": "security",
  "עלות": "cost",
  "טוקנים": "tokens",
  "אחזור": "retrieval",
  "סוכנים-במקביל": "parallel-agents",
};

/** The permanent redirects of the old Hebrew developer tag pages (trailingSlash is on, so one source covers both spellings). */
export const DEVELOPER_TAG_REDIRECTS: PermanentRedirect[] = Object.entries(DEVELOPER_TAG_MAP).map(([he, en]) => ({
  // the request path reaches the matcher percent-encoded, so the Hebrew source is written encoded
  source: `/developer/tags/${encodeURIComponent(he)}`,
  destination: `/developer/tags/${en}/`,
  permanent: true as const,
}));

/**
 * Two tags of one mode that meant the same thing, merged into one: old tag -> the tag that stays. Each old address
 * (the mode's page, its Markdown twin and the cross-mode page) answers a permanent redirect to the same page of the
 * tag that stays.
 */
export const MERGED_TAGS: { mode: "philosopher" | "together"; from: string; to: string }[] = [
  { mode: "philosopher", from: "הרמב״ם", to: "רמב״ם" },
  { mode: "together", from: "אייג׳נטים", to: "סוכני AI" },
  { mode: "together", from: "vibe coding", to: "וייב קודינג" },
];

export const MERGED_TAG_REDIRECTS: PermanentRedirect[] = MERGED_TAGS.flatMap(({ mode, from, to }) => {
  const [a, b] = [encodeURIComponent(from), encodeURIComponent(to)];
  return [
    { source: `/${mode}/tags/${a}`, destination: `/${mode}/tags/${b}/`, permanent: true as const },
    { source: `/${mode}/tags/${a}.md`, destination: `/${mode}/tags/${b}.md`, permanent: true as const },
    { source: `/tags/${a}`, destination: `/tags/${b}/`, permanent: true as const },
  ];
});

export const LEGACY_REDIRECTS: PermanentRedirect[] = [
  { source: "/between", destination: "/together/", permanent: true },
  { source: "/between/:path*", destination: "/together/:path*", permanent: true },
  { source: "/rss/between.xml", destination: "/rss/together.xml", permanent: true },
  ...DEVELOPER_TAG_REDIRECTS,
  ...MERGED_TAG_REDIRECTS,
];
