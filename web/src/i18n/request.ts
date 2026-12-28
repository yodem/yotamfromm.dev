import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

// Without locale routing, requestLocale is usually undefined; callers pass the locale of the page's mode
// (localeOfMode) to getTranslations, and anything else falls back to Hebrew. A missing English message is a bug:
// it throws (the static build of the page fails) instead of printing a key path to a reader.
export default getRequestConfig(async ({ requestLocale, locale: explicit }) => {
  const requested = explicit ?? (await requestLocale);
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
    onError: (e) => {
      if (locale === "en") throw e;
      console.error(e);
    },
  };
});
