import Image from "next/image";
import Link from "next/link";
import type { Role } from "@/lib/access";
import { accountLinksFor, navFor } from "@/lib/navigation";
import AccountMenu from "@/components/AccountMenu";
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
  html[data-hero-header="over"] .site-header .wordmark,
  html[data-hero-header="over"] .site-header .site-nav a:not([href="/register"]) { color: var(--color-on-dark); }
  html[data-hero-header="over"] .site-header .wordmark-alumni { fill: var(--color-on-dark); }
  @media (prefers-reduced-motion: no-preference) {
    .site-header .wordmark,
    .site-header .site-nav a:not([href="/register"]) { transition: color var(--motion-base) var(--ease); }
    .site-header .wordmark-alumni { transition: fill var(--motion-base) var(--ease); }
    .site-header .site-header-inner { transition: background-color var(--motion-base) var(--ease), border-color var(--motion-base) var(--ease); }
  }
`;

export default function SiteHeader({ user }: Props) {
  const viewer = user ? { id: user.id, role: user.role } : null;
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
        </Link>
        <nav className="site-nav" aria-label="Main">
          <NavLinks links={navFor(viewer)} />
        </nav>
        {user && <AccountMenu name={user.fullName} links={accountLinksFor(viewer)} />}
      </div>
    </header>
  );
}
