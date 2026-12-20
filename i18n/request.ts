// next-intl's request setup (Week 12): the language comes from the locale cookie (set by the
// TR | EN switch in the header), Turkish when there is none. Messages live in messages/*.json.
import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, type Locale } from "./locales";

export default getRequestConfig(async () => {
  const stored = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale: Locale = isLocale(stored) ? stored : DEFAULT_LOCALE;
  const messages = locale === "en" ? (await import("../messages/en.json")).default : (await import("../messages/tr.json")).default;
  return { locale, messages };
});
