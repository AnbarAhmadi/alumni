// Navigation (Week 10): THE one menu list of the site header, following the "Navigation"
// table in ddd.md. Who sees an item comes from the access rules (lib/access.ts): an item
// is shown only if the viewer may open its page. Only looks; the guards are the real check.
//
// No server-only imports, so the header's client part can import it too.

import { can, type AccessKey, type Role, type Viewer } from "@/lib/access";

type NavItem = {
  label: string;
  href: string;
  page: AccessKey; // the page's access key in lib/access.ts
  // true: only for visitors who are logged out (Log in, Register).
  loggedOutOnly?: boolean;
  // Week 11: "account" items are in the account menu (the user's name), not the main bar.
  area?: "main" | "account";
};

const NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/", page: "page /" },
  { label: "About", href: "/about", page: "page /about" },
  { label: "Announcements", href: "/announcements", page: "page /announcements" },
  { label: "Users", href: "/users", page: "page /users" },
  { label: "Jobs", href: "/jobs", page: "page /jobs" },
  { label: "My profile", href: "/me", page: "page /me", area: "account" },
  { label: "My applications", href: "/me/applications", page: "page /me/applications", area: "account" },
  { label: "Admin", href: "/admin", page: "page /admin" },
  { label: "Log in", href: "/login", page: "page /login", loggedOutOnly: true },
  { label: "Register", href: "/register", page: "page /register", loggedOutOnly: true },
];

export type NavLink = { label: string; href: string };

function visible(viewer: Viewer, area: "main" | "account"): NavLink[] {
  return NAV_ITEMS.filter((item) => {
    if ((item.area ?? "main") !== area) return false;
    if (item.loggedOutOnly) return viewer === null;
    return can(item.page, viewer);
  }).map((item) => ({ label: item.label, href: item.href }));
}

// The main bar's items this viewer sees, in order (Home ... Admin, or Log in and Register).
export function navFor(viewer: Viewer): NavLink[] {
  return visible(viewer, "main");
}

// The account menu's links (Week 11): My profile, My applications. Log out is a form, added
// by the menu itself. Empty when logged out.
export function accountLinksFor(viewer: Viewer): NavLink[] {
  return visible(viewer, "account");
}

// The href of the current page's item: the longest href that matches the path, so
// /me/applications marks "My applications" and not also "My profile".
export function currentHref(pathname: string, links: NavLink[]): string | null {
  const matches = links
    .map((link) => link.href)
    .filter((href) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)));
  return matches.sort((a, b) => b.length - a.length)[0] ?? null;
}

// The small role label next to the user's name.
export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Admin",
  ALUMNI: "Alumni",
  STUDENT: "Student",
};
