"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { logoutAction } from "@/app/login/actions";
import LanguageSwitch from "@/components/LanguageSwitch";
import { currentHref, type NavLink } from "@/lib/navigation";

// The header's menu below 1024px (the hamburger). The button sits in the header bar; the
// drawer is rendered into <body> through a portal, so it is not inside the header's frosted
// box (a backdrop-filter there would trap a fixed element inside the header). The drawer
// holds every nav link, the user's name with My profile, My applications and Log out (or
// nothing when logged out, since the nav then has Log in / Register), and the language switch.
// It closes on a link click, the ✕, a click on the backdrop and Esc; it traps Tab while open
// and locks page scroll. Above 1024px the button and the drawer are not shown.
type Props = {
  links: NavLink[];
  account: { name: string; links: NavLink[] } | null;
};

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

export default function MobileMenu({ links, account }: Props) {
  const t = useTranslations("account");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLDivElement>(null);
  const current = currentHref(pathname, links);

  // restoreFocus: the keyboard and ✕ users go back to the hamburger; a link click or a
  // backdrop click lets the page take the focus.
  const close = (restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) toggle.current?.focus();
  };

  // While open: scroll lock, focus on ✕ (the first button in the drawer), Tab kept inside
  // the drawer, Esc closes, and the drawer closes if the window grows past 1024px.
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const body = document.body;
    const savedHtml = html.style.overflow;
    const savedBody = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    drawer.current?.querySelector<HTMLElement>("button")?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close(true);
        return;
      }
      if (event.key !== "Tab" || !drawer.current) return;
      const items = Array.from(drawer.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const inside = active instanceof Node && drawer.current.contains(active);
      if (event.shiftKey && (!inside || active === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (!inside || active === last)) {
        event.preventDefault();
        first.focus();
      }
    };
    const wide = window.matchMedia("(min-width: 1024px)");
    const onWide = () => {
      if (wide.matches) setOpen(false);
    };

    document.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      document.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
      html.style.overflow = savedHtml;
      body.style.overflow = savedBody;
    };
  }, [open]);

  return (
    <>
      <button
        ref={toggle}
        type="button"
        className="mobile-menu-toggle"
        aria-label="Menu"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen(true)}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
      {open &&
        createPortal(
          <>
            <div className="mobile-menu-backdrop" aria-hidden="true" onClick={() => close(false)} />
            <div ref={drawer} id="mobile-menu" className="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu">
              <div className="mobile-menu-top">
                <button type="button" className="mobile-menu-close" aria-label="Close menu" onClick={() => close(true)}>
                  ✕
                </button>
              </div>
              <nav aria-label="Main">
                <ul className="mobile-menu-links">
                  {links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        aria-current={link.href === current ? "page" : undefined}
                        onClick={() => close(false)}
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
              {account && (
                <section className="mobile-menu-account" aria-label="Account">
                  <p className="mobile-menu-name">{account.name}</p>
                  <ul className="mobile-menu-links">
                    {account.links.map((link) => (
                      <li key={link.href}>
                        <Link
                          href={link.href}
                          aria-current={link.href === current ? "page" : undefined}
                          onClick={() => close(false)}
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                    <li>
                      {/* A POST form, as in the desktop account menu: a prefetch can never log anyone out. */}
                      <form action={logoutAction}>
                        <button type="submit" className="mobile-menu-logout">
                          {t("logout")}
                        </button>
                      </form>
                    </li>
                  </ul>
                </section>
              )}
              <div className="mobile-menu-lang">
                <LanguageSwitch />
              </div>
            </div>
          </>,
          document.body,
        )}
    </>
  );
}
