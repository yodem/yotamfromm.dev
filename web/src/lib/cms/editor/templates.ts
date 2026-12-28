// "Create new entry" templates, one per type: the starting fields and a body skeleton of headings only. No facts,
// no sample prose: the brackets tell Yotam what goes there, and the save keeps them only if he leaves them.
// Pure and client-safe.
import type { EntryDraft, EntryMode, EntryType } from "./fields";

export interface EntryTemplate {
  type: EntryType;
  comments: boolean;
  body: string;
  abstract: string;
}

export const TEMPLATES: Record<EntryType, EntryTemplate> = {
  post: {
    type: "post",
    comments: true,
    abstract: "",
    body: "[פתיחה: השאלה או הרגע שהפוסט יוצא ממנו]\n\n## [פרק ראשון]\n\n## [פרק שני]\n",
  },
  article: {
    type: "article",
    comments: true,
    abstract: "[תקציר: הטענה המרכזית, הדרך והמסקנה, בכמה משפטים]",
    body: "## מבוא\n\n## [פרק ראשון]\n\n## [פרק שני]\n\n## סיכום\n",
  },
  study: {
    type: "study",
    comments: true,
    abstract: "",
    body: "## המקורות\n\n## השאלות\n\n## [עיון]\n\n## סיכום\n",
  },
  project: {
    type: "project",
    comments: false,
    abstract: "",
    body: "## מה זה\n\n## למה\n\n## איך זה בנוי\n\n## מה הלאה\n",
  },
};

/** A fresh draft for `mode` and `type` from its template. */
export function newDraft(mode: EntryMode, type: EntryType, today: string = new Date().toISOString().slice(0, 10)): EntryDraft {
  const t = TEMPLATES[type];
  return {
    mode,
    slug: "",
    type,
    title: "",
    summary: "",
    category: "",
    seriesSlug: "",
    seriesOrder: "",
    tags: [],
    status: "draft",
    publishedAt: today,
    comments: t.comments,
    abstract: t.abstract,
    body: t.body,
    coverSrc: "",
    coverAlt: "",
    coverPrompt: "",
    coverProvider: "manual",
    sourceNote: "",
  };
}
