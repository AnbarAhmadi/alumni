import Link from "next/link";

// The dense site footer: the wordmark and promise, two short link lists (public pages and
// help) and the copyright line. Used by app/layout.tsx and by app/global-error.tsx.
export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="column footer-grid">
        <div className="footer-brand">
          <p className="footer-wordmark">Alumnest</p>
          <p>Stay connected after graduation. The alumni platform of the Management Information Systems Department, Istanbul University.</p>
        </div>
        <nav aria-labelledby="footer-explore">
          <h2 id="footer-explore" className="footer-title">Explore</h2>
          <ul className="footer-links">
            <li><Link href="/">Home</Link></li>
            <li><Link href="/about">About</Link></li>
            <li><Link href="/announcements">Announcements</Link></li>
            <li><Link href="/jobs">Jobs</Link></li>
          </ul>
        </nav>
        <nav aria-labelledby="footer-help">
          <h2 id="footer-help" className="footer-title">Help</h2>
          <ul className="footer-links">
            <li><Link href="/#questions">Questions</Link></li>
            <li><Link href="/forgot-password">Forgot your password?</Link></li>
            <li><Link href="/api/swagger" prefetch={false}>API reference</Link></li>
          </ul>
        </nav>
      </div>
      <div className="column">
        <p className="footer-bottom">© {new Date().getFullYear()} Management Information Systems, Istanbul University</p>
      </div>
    </footer>
  );
}
