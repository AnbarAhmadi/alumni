import { useLocale, useTranslations } from "next-intl";
import { setLocaleAction } from "@/i18n/actions";
import { LOCALES } from "@/i18n/locales";

// "TR | EN" in the header (Week 12). A form with one submit button per language, so it works
// without JavaScript. The current language is marked with aria-current; its colour comes from
// the header's CSS (white over the homepage photo, black elsewhere).
export default function LanguageSwitch() {
  const current = useLocale();
  const t = useTranslations("language");
  return (
    <form action={setLocaleAction} className="lang-switch" role="group" aria-label={t("label")}>
      {LOCALES.map((locale, i) => (
        <span key={locale} className="lang-item">
          {i > 0 && <span className="lang-sep" aria-hidden="true">|</span>}
          <button
            type="submit"
            name="locale"
            value={locale}
            className="lang-option"
            lang={locale}
            aria-current={locale === current ? "true" : undefined}
            aria-label={`${locale.toUpperCase()} – ${t(locale)}`}
          >
            {locale.toUpperCase()}
          </button>
        </span>
      ))}
    </form>
  );
}
