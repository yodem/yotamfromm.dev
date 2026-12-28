const number = { he: new Intl.NumberFormat("he-IL"), en: new Intl.NumberFormat("en-US") };

/** "צפייה אחת", "12 צפיות"; in English "1 view", "12 views". Pure and client-safe. */
export const viewsLabel = (n: number, locale: "he" | "en" = "he"): string =>
  locale === "en" ? (n === 1 ? "1 view" : `${number.en.format(n)} views`) : n === 1 ? "צפייה אחת" : `${number.he.format(n)} צפיות`;
