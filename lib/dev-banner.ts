// The localStorage key that remembers the development banner was dismissed. It lives here, not in
// components/DevBanner.tsx, because a server component (app/layout.tsx) can't read a value
// exported from a "use client" file.
export const DEV_BANNER_KEY = "alumnest-dev-banner-dismissed";
