// The site's address and the client behind a reverse proxy (ddd.md Deployment).
// In production the app runs behind Traefik (Coolify): the browser talks to Traefik, and
// Traefik talks to the app over plain http on port 3000. So the app can't see the client's
// IP or protocol itself; it reads the X-Forwarded-* headers the proxy adds.
//
// Everything is read from process.env when called (at runtime, never at build time), and
// this file has no server-only imports, so proxy.ts can use it too.

// APP_URL without a trailing slash, or "" when it isn't set.
export function appUrl(): string {
  return process.env.APP_URL?.trim().replace(/\/+$/, "") ?? "";
}

// Cookies get `secure` only when the site is served over https (APP_URL starts with https://).
// The site may first run over plain http on an IP address, where a secure cookie would never
// be sent back and login would silently fail.
export function secureCookies(): boolean {
  return /^https:\/\//i.test(appUrl());
}

// The last value of a comma-separated forwarded header. Proxies APPEND to these headers, so
// the last value is the one our own proxy (the closest hop) wrote; the first ones could come
// from the client and are never trusted.
function lastValue(header: string | null): string | undefined {
  return header?.split(",").at(-1)?.trim() || undefined;
}

// The client's IP for the rate limiter: the last X-Forwarded-For entry (added by Traefik, or by
// Next.js itself from the socket when there is no proxy), then X-Real-IP, else "unknown".
export function clientIp(headers: Headers): string {
  return lastValue(headers.get("x-forwarded-for")) || headers.get("x-real-ip")?.trim() || "unknown";
}

const HOST = /^(?:[a-z0-9-]+(?:\.[a-z0-9-]+)*|\[[0-9a-f:.]+\])(?::\d{1,5})?$/i;

// The origin (https://example.com) for absolute redirects. APP_URL when it is set; otherwise
// the protocol from X-Forwarded-Proto (http or https only) and the host from X-Forwarded-Host
// or Host (checked, so a strange header can't send the browser elsewhere). Never request.url:
// behind a proxy Next.js builds that from its own address (http://0.0.0.0:3000).
export function siteOrigin(headers: Headers): string {
  const configured = appUrl();
  if (/^https?:\/\/\S+$/i.test(configured)) {
    try {
      return new URL(configured).origin;
    } catch {
      // Not a URL: fall back to the headers below.
    }
  }
  const proto = lastValue(headers.get("x-forwarded-proto"))?.toLowerCase();
  const host = lastValue(headers.get("x-forwarded-host")) ?? headers.get("host")?.trim();
  return `${proto === "https" ? "https" : "http"}://${host && HOST.test(host) ? host : "localhost"}`;
}

// An absolute URL on this site for a path such as "/login?next=%2Fusers".
export function siteUrl(path: string, headers: Headers): URL {
  return new URL(path, siteOrigin(headers));
}
