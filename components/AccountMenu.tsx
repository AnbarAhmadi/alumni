"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { logoutAction } from "@/app/login/actions";
import { currentHref, type NavLink } from "@/lib/navigation";

// The account menu of the header (Week 11, ddd.md Navigation): the user's name with a small
// chevron opens My profile, My applications and Log out. A <details>, so it opens with one
// click or Enter/Space, and even without JavaScript. With JavaScript it also closes on
// Escape (focus back on the name), a click outside, focus leaving it, choosing an item and
// a page change. On a phone it opens inside the header (globals.css .account-menu).
export default function AccountMenu({ name, links }: { name: string; links: NavLink[] }) {
  const t = useTranslations("account");
  const menu = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();
  const current = currentHref(pathname, links);
  // The page the menu was opened on: on another page (after a navigation) it is closed.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (value: boolean) => setOpenOn(value ? pathname : null);

  // While open: a click or tap anywhere outside closes it, and so does Escape (wherever the
  // focus is), which puts the focus back on the name.
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      menu.current?.querySelector("summary")?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps -- setOpen only changes with the page, which closes the menu


  return (
    <details
      ref={menu}
      className="account-menu"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      onBlur={(event) => {
        // Tab past the last item (or Shift+Tab before the name) closes it.
        if (!menu.current?.contains(event.relatedTarget as Node | null) && event.relatedTarget !== null) setOpen(false);
      }}
    >
      <summary className="account-menu-button">
        <span className="visually-hidden">{t("menuFor")}</span>
        {name}
        <svg className="account-menu-chevron" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <div className="account-menu-panel">
        <ul>
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} aria-current={link.href === current ? "page" : undefined} onClick={() => setOpen(false)}>
                {link.label}
              </Link>
            </li>
          ))}
          <li>
            {/* A POST form, not a link, so a prefetch or a crawler can never log anyone out. */}
            <form action={logoutAction}>
              <button type="submit" className="account-menu-logout">{t("logout")}</button>
            </form>
          </li>
        </ul>
      </div>
    </details>
  );
}
