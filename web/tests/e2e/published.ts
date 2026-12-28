// The two real philosopher pieces the STUB server publishes in its scratch copy of the content (playwright.config.ts
// flips their status before building). In the committed content they stay drafts (round 2: nothing published).
// A post (comments take posts and articles, not study notes) and an article with chapters (P4); r4 H4-16 adds one
// together post, so the Sefaria Linker spec has a real together item page. Specs that need a philosopher piece filter
// by mode as well as type.
export const E2E_PUBLISHED = [
  { mode: "philosopher", type: "post", slug: "bilaam-and-moses" },
  { mode: "philosopher", type: "article", slug: "religious-progress-kant-hermann-cohen" },
  { mode: "together", type: "post", slug: "yahadutechnologia-01" },
] as const;
