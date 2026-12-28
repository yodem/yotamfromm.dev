// Hebrew copy for the CMS entry editor and the Media Library (G23 part 2), from messages/he.json (admin.cms.editor,
// admin.cms.media). Client-safe, and the one admin exception to "he.json is never bundled for the browser": the
// field rules in fields.ts run on blur in the form and again on the server with the same messages, so the editor's
// client chunk carries he.json. These are admin-only pages (never a public bundle).
// No invented facts: the copy describes the editor, never Yotam or his work.
import { createTranslator, type AbstractIntlMessages } from "next-intl";
import messages from "../../../../messages/he.json";

const E = messages.admin.cms.editor;
const Mm = messages.admin.cms.media;

function tr(namespace: string) {
  return createTranslator({
    locale: "he",
    messages: messages as unknown as AbstractIntlMessages,
    namespace,
    onError: (e) => {
      if (process.env.NODE_ENV !== "production") throw e;
    },
  }) as unknown as (key: string, values?: Record<string, string | number>) => string;
}
const te = tr("admin.cms.editor");
const tm = tr("admin.cms.media");

export const EDITOR_COPY = {
  ...E,
  newTitle: (label: string) => te("newTitle", { label }),
  tagRemove: (t: string) => te("tagRemove", { t }),
  restoreFound: (when: string) => te("restoreFound", { when }),
  saved: (published: boolean) => (published ? E.saved.published : E.saved.draft),
  errorSummary: (n: number) => te("errorSummary", { n }),
  md: {
    ...E.md,
    goTo: (h: string) => te("md.goTo", { h }),
    words: (n: number) => te("md.words", { n }),
  },
};

export const MEDIA_COPY = {
  ...Mm,
  count: (n: number) => tm("count", { n }),
  selectFor: (slug: string) => tm("selectFor", { slug }),
};
