import Link from "next/link";
import { useTranslations } from "next-intl";

// The dense site footer: the wordmark and promise, two short link lists (public pages and
// help) and the copyright line. Used by app/layout.tsx and by app/global-error.tsx.
export default function SiteFooter() {
  const t = useTranslations("footer");
  return (
    <footer className="site-footer">
      <div className="column footer-grid">
        <div className="footer-brand">
          <p className="footer-wordmark">Alumnest</p>
          <p>{t("tagline")}</p>
        </div>
        <nav aria-labelledby="footer-explore">
          <h2 id="footer-explore" className="footer-title">{t("explore")}</h2>
          <ul className="footer-links">
            <li><Link href="/">{t("home")}</Link></li>
            <li><Link href="/about">{t("about")}</Link></li>
            <li><Link href="/announcements">{t("announcements")}</Link></li>
            <li><Link href="/jobs">{t("jobs")}</Link></li>
          </ul>
        </nav>
        <nav aria-labelledby="footer-help">
          <h2 id="footer-help" className="footer-title">{t("help")}</h2>
          <ul className="footer-links">
            <li><Link href="/#questions">{t("questions")}</Link></li>
            <li><Link href="/forgot-password">{t("forgotPassword")}</Link></li>
            <li><Link href="/api/swagger" prefetch={false}>{t("apiReference")}</Link></li>
          </ul>
        </nav>
      </div>
      <div className="column">
        <p className="footer-bottom">{t("copyright", { year: new Date().getFullYear() })}</p>
      </div>
    </footer>
  );
}
