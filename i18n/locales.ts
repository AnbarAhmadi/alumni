// The languages of the site (Week 12). The language is kept in a cookie, not in the URL:
// every route stays the same. Default: Turkish. No server-only imports, so client components can use it.
export const LOCALES = ["tr", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "tr";
export const LOCALE_COOKIE = "alumnest_locale";

export function isLocale(value: unknown): value is Locale {
  return LOCALES.includes(value as Locale);
}
