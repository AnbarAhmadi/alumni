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

// The site header: the wordmark "Homecoming" (BRAND.md Mark), the main bar for this user
// (lib/navigation.ts, from the access rules; only looks, the guards are the real check), and
// when logged in the account menu (Week 11): the user's name opens My profile, My
// applications and Log out. The role badge is on /me, not here.
export default function SiteHeader({ user }: Props) {
  const viewer = user ? { id: user.id, role: user.role } : null;
  return (
    <header className="site-header">
      <div className="column site-header-inner">
        <Link href="/" className="wordmark">Homecoming</Link>
        <nav className="site-nav" aria-label="Main">
          <NavLinks links={navFor(viewer)} />
        </nav>
        {user && <AccountMenu name={user.fullName} links={accountLinksFor(viewer)} />}
      </div>
    </header>
  );
}
