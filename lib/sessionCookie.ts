// The session cookie's name, on its own so proxy.ts can use it without importing the
// database code of lib/session.ts.
// Keeps the old product name "homecoming" on purpose: renaming the cookie would log everyone out.
export const SESSION_COOKIE = "homecoming_session";
