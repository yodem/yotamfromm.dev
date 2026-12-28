// messages/he.json outside a request: library code (mails, the analytics stub), admin pages and the client props they
// build. No request context, provider or plugin alias needed, so it works the same in pages, scripts and vitest.
// Request-scoped pages keep using getTranslations; both read the same file.
import { createTranslator, type AbstractIntlMessages } from "next-intl";
import messages from "../../messages/he.json";
import english from "../../messages/en.json";
import type { Locale } from "./routing";

/** The whole of he.json, typed (server code only: never import this from a "use client" module). */
export const HE = messages;
export type HeMessages = typeof messages;

export type HeValues = Record<string, string | number | Date>;
export interface HeT {
  (key: string, values?: HeValues): string;
  /** The raw value (an array or object, e.g. a list of strings). */
  raw(key: string): unknown;
}

/** A translator for one namespace of he.json, e.g. heT("admin.topics")("count", { n: 3 }). */
export function heT(namespace: string): HeT {
  return createTranslator({
    locale: "he",
    messages: messages as unknown as AbstractIntlMessages,
    namespace,
    // A missing key is a bug: fail loudly outside production, never print the key path to a reader.
    onError: (e) => {
      if (process.env.NODE_ENV !== "production") throw e;
    },
  }) as unknown as HeT;
}

/** The English catalogue (messages/en.json): the developer section's copy. A partial of he.json: scripts/check-messages.mjs
 * enforces key-for-key parity inside the namespaces its `_scope` lists. Server code only. */
export const EN = english;

/**
 * The catalogue of one locale, typed as he.json. English is a partial of it (only the namespaces `_scope` lists), so
 * read from it only what a page of that locale uses; the missing-key test and next-intl's strict onError (request.ts)
 * fail loudly on any gap.
 */
export const copyOf = (locale: Locale): HeMessages => (locale === "en" ? (EN as unknown as HeMessages) : HE);

/** A translator for one namespace of one locale's catalogue (library code outside a request). */
export function tFor(locale: Locale, namespace: string): HeT {
  return createTranslator({
    locale,
    messages: (locale === "en" ? EN : messages) as unknown as AbstractIntlMessages,
    namespace,
    onError: (e) => {
      if (process.env.NODE_ENV !== "production" || locale === "en") throw e;
    },
  }) as unknown as HeT;
}
