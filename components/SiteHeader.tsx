import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { Role } from "@/lib/access";
import { accountLinksFor, navFor } from "@/lib/navigation";
import AccountMenu from "@/components/AccountMenu";
import LanguageSwitch from "@/components/LanguageSwitch";
import MobileMenu from "@/components/MobileMenu";
import NavLinks from "@/components/NavLinks";

type Props = {
  // The logged-in user (Week 10), or nothing when logged out. Passed by app/layout.tsx;
  // app/global-error.tsx passes nothing, so it always shows the logged-out links.
  user?: { id: number; fullName: string; role: Role } | null;
};

// The site header: the logo and the three-line "Istanbul University Alumni" wordmark (BRAND.md Mark), the main bar for this user
// (lib/navigation.ts, from the access rules; only looks, the guards are the real check), and
// when logged in the account menu (Week 11): the user's name opens My profile, My
// applications and Log out. The role badge is on /me, not here.
// The width of all three wordmark lines, in the SVG's own units (about the width of "UNIVERSITY").
const WORDMARK_WIDTH = 78;

// Text colours of the header (Week 12). On every page they are black (#111). On the homepage,
// while the header is over the hero photo, they are white (html[data-hero-header="over"] is set
// by components/HeaderOffset.tsx); after scrolling past the hero, black again, with a smooth
// transition. "ALUMNI" is burgundy (#550001), white over the photo. Register keeps its own look.
const CSS = `
  .site-header .wordmark-svg { height: 32px; }
  @media (max-width: 767px) { .site-header .wordmark-svg { height: 27px; } }
  .site-header .wordmark,
  .site-header .site-nav a:not([href="/register"]) { color: #111; }
  .site-header .wordmark-alumni { fill: #550001; }
  /* The TR | EN switch: black like the nav, white over the homepage photo. */
  .site-header .lang-switch { color: #111; }
  html[data-hero-header="over"] .site-header .lang-switch { color: var(--color-on-dark); }
  .lang-switch { display: inline-flex; align-items: center; gap: 2px; font-size: var(--font-size-small); font-weight: 500; }
  .lang-option { padding: 2px 6px; border: 0; border-radius: var(--radius-pill); background: none; color: inherit; font: inherit; cursor: pointer; }
  .lang-option:hover { text-decoration: underline; text-underline-offset: 3px; }
  .lang-option[aria-current="true"] { background: color-mix(in srgb, currentColor 16%, transparent); font-weight: 700; }
  .lang-sep { opacity: 0.5; padding: 0 2px; }
  /* The "Beta" pill next to the wordmark. */
  .site-header .beta-pill {
    flex-shrink: 0;
    padding: 2px 6px;
    border: 1px solid #E8737B;
    border-radius: var(--radius-pill);
    color: #E8737B;
    font-size: 0.625rem;
    font-weight: 600;
    line-height: 1;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  html[data-hero-header="over"] .site-header .wordmark,
  html[data-hero-header="over"] .site-header .site-nav a:not([href="/register"]) { color: var(--color-on-dark); }
  html[data-hero-header="over"] .site-header .wordmark-alumni { fill: var(--color-on-dark); }
  /* Below 1024px: the logo and wordmark on the left, the hamburger on the right, one line.
     The nav, language switch and account menu move into the drawer (components/MobileMenu.tsx). */
  .mobile-menu-toggle { display: none; }
  .site-header .mobile-menu-toggle { color: #111; }
  html[data-hero-header="over"] .site-header .mobile-menu-toggle { color: var(--color-on-dark); }
  @media (max-width: 1023px) {
    .site-header-inner { flex-wrap: nowrap; }
    .site-header-inner > .site-nav,
    .site-header-inner > .lang-switch,
    .site-header-inner > .account-menu { display: none; }
    .mobile-menu-toggle {
      display: inline-flex;
      flex-shrink: 0;
      align-items: center;
      justify-content: center;
      width: 44px;
      height: 44px;
      padding: 0;
      border: 0;
      border-radius: var(--radius-pill);
      background: none;
      cursor: pointer;
    }
  }
  /* The drawer and its backdrop are rendered in <body> (not inside the header), so they are styled here. */
  .mobile-menu-backdrop { position: fixed; inset: 0; z-index: 60; background: rgb(17 17 17 / 0.4); }
  .mobile-menu {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    z-index: 61;
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    width: min(88vw, 360px);
    padding: var(--space-3);
    overflow-y: auto;
    overscroll-behavior: contain;
    border-left: 1px solid var(--color-line);
    background: var(--color-surface);
    color: #111;
  }
  .mobile-menu-top { display: flex; justify-content: flex-end; }
  .mobile-menu-close {
    width: 44px;
    height: 44px;
    border: 0;
    border-radius: var(--radius-pill);
    background: none;
    color: #111;
    font-size: 20px;
    line-height: 1;
    cursor: pointer;
  }
  .mobile-menu-links,
  .mobile-menu-account ul { display: grid; gap: var(--space-1); margin: 0; padding: 0; list-style: none; }
  .mobile-menu-links a,
  .mobile-menu-logout {
    display: block;
    width: 100%;
    padding: var(--space-2) var(--space-3);
    border: 0;
    border-radius: var(--radius);
    background: none;
    color: #111;
    font: inherit;
    font-size: var(--font-size-body);
    text-align: left;
    text-decoration: none;
    cursor: pointer;
  }
  .mobile-menu-links a:hover,
  .mobile-menu-logout:hover { background: var(--color-pale); }
  .mobile-menu-links a[aria-current="page"] { color: var(--color-accent); font-weight: 600; }
  .mobile-menu-links a[href="/register"] { background: var(--color-navy); color: var(--color-on-dark); text-align: center; }
  .mobile-menu-name { margin: 0 0 var(--space-1); padding: 0 var(--space-3); color: var(--color-muted); font-size: var(--font-size-small); }
  .mobile-menu-account { padding-top: var(--space-3); border-top: 1px solid var(--color-line); }
  .mobile-menu-lang { padding-top: var(--space-3); border-top: 1px solid var(--color-line); }
  .mobile-menu .lang-switch { color: #111; }
  @media (prefers-reduced-motion: no-preference) {
    .site-header .wordmark,
    .site-header .site-nav a:not([href="/register"]) { transition: color var(--motion-base) var(--ease); }
    .site-header .wordmark-alumni { transition: fill var(--motion-base) var(--ease); }
    .site-header .site-header-inner { transition: background-color var(--motion-base) var(--ease), border-color var(--motion-base) var(--ease); }
  }
`;

// The menu labels are translated by their link (the list in lib/navigation.ts stays the one list).
const NAV_KEYS: Record<string, string> = {
  "/": "home",
  "/about": "about",
  "/announcements": "announcements",
  "/users": "users",
  "/jobs": "jobs",
  "/me": "myProfile",
  "/me/applications": "myApplications",
  "/admin": "admin",
  "/login": "login",
  "/register": "register",
};

export default function SiteHeader({ user }: Props) {
  const viewer = user ? { id: user.id, role: user.role } : null;
  const t = useTranslations("nav");
  const tn = useTranslations("devNotice");
  const translate = (links: { label: string; href: string }[]) => links.map((link) => ({ ...link, label: t(NAV_KEYS[link.href]) }));
  return (
    <header className="site-header">
      <style>{CSS}</style>
      <div className="column site-header-inner">
        {/* The home link: the university logo and the wordmark, together. The wordmark is an inline
            SVG made of real text: the three lines have the same textLength, with the letter-spacing
            adjusted to fit (lengthAdjust="spacing"), so their left and right edges line up. The
            link is named by aria-label; the SVG is only the picture of the name. */}
        <Link
          href="/"
          className="wordmark"
          aria-label="Istanbul University Alumni"
          style={{ display: "inline-flex", alignItems: "center", gap: "var(--space-2)" }}
        >
          <Image src="/iu-logo.png" alt="Istanbul University logo" width={32} height={32} style={{ width: 32, height: 32, flexShrink: 0 }} />
          <svg
            className="wordmark-svg"
            viewBox={`0 0 ${WORDMARK_WIDTH} 28.2`}
            aria-hidden="true"
            focusable="false"
            style={{ display: "block", width: "auto" }}
          >
            <text x="0" y="8.2" textLength={WORDMARK_WIDTH} lengthAdjust="spacing" fill="currentColor" style={{ fontFamily: "var(--font-heading)", fontSize: 12, fontWeight: 700 }}>
              ISTANBUL
            </text>
            <text x="0" y="19" textLength={WORDMARK_WIDTH} lengthAdjust="spacing" fill="currentColor" style={{ fontFamily: "var(--font-heading)", fontSize: 12, fontWeight: 400 }}>
              UNIVERSITY
            </text>
            <text className="wordmark-alumni" x="0" y="27.6" textLength={WORDMARK_WIDTH} lengthAdjust="spacing" style={{ fontFamily: "var(--font-body)", fontSize: 7.6, fontWeight: 500 }}>
              ALUMNI
            </text>
          </svg>
          <span className="beta-pill">{tn("beta")}</span>
        </Link>
        <nav className="site-nav" aria-label="Main">
          <NavLinks links={translate(navFor(viewer))} />
        </nav>
        <LanguageSwitch />
        {user && <AccountMenu name={user.fullName} links={translate(accountLinksFor(viewer))} />}
        <MobileMenu
          links={translate(navFor(viewer))}
          account={user ? { name: user.fullName, links: translate(accountLinksFor(viewer)) } : null}
        />
      </div>
    </header>
  );
}
