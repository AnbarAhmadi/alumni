// Login with Google service (Week 11, ddd.md Login with Google): the rules of the flow.
// The controller handles the cookies and redirects; this file decides. It calls
// GoogleAuthProvider for Google and UserModel for the data; it never talks to Google itself.
//
// The state, the code, the tokens and the client secret are never logged or returned.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { logServerError } from "@/lib/withLogger";
import { ConflictError, RegistrationError, UserModel, type FieldError, type UserAccount } from "@/models/User";
import { GoogleAuthProvider, GoogleAuthProviderError, type GoogleProfile } from "@/providers/GoogleAuthProvider";

const provider = GoogleAuthProvider;

export const STATE_MINUTES = 10;
export const PENDING_MINUTES = 15;

// The messages /login shows for each problem (?google=<problem>).
export const GOOGLE_ERRORS = {
  notConfigured: "Login with Google isn't set up yet.",
  state: "Google sign-in couldn't be checked. Try again.",
  cancelled: "Google sign-in was cancelled.",
  expired: "Your Google sign-in timed out. Log in with Google again.",
  emailTaken: "An account with this email already exists. Log in with Google again to link it.",
  unverified: "Google hasn't verified this email address, so it can't be used here.",
  conflict: "This account is already linked to another Google account.",
  failed: "Google sign-in didn't work. Try again later.",
  rateLimited: "Too many attempts, try again later.", // Week 11, ddd.md Rate limiting
} as const;
export type GoogleProblem = keyof typeof GOOGLE_ERRORS;

function appUrl(): string {
  return process.env.APP_URL?.trim().replace(/\/+$/, "") ?? "";
}

function redirectUri(): string {
  return `${appUrl()}/login/google/callback`;
}

// The names of every missing or invalid setting (never their values). Empty: Google is set up.
export function missingSettings(): string[] {
  const missing = provider.missingSettings();
  if (!/^https?:\/\/\S+$/.test(appUrl())) missing.push("APP_URL");
  return missing;
}

export type StartResult = { code: "notConfigured"; missing: string[] } | { code: "redirect"; url: string; state: string };

// Step 1: a new random state (the controller keeps it in a cookie) and Google's sign-in address.
export function start(): StartResult {
  const missing = missingSettings();
  if (missing.length > 0) {
    console.warn(`GoogleAuthService: login with Google isn't set up (missing or invalid in .env: ${missing.join(", ")})`);
    return { code: "notConfigured", missing };
  }
  const state = randomBytes(32).toString("base64url");
  return { code: "redirect", url: provider.signInUrl({ state, redirectUri: redirectUri() }), state };
}

function sameText(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

// ADMIN_EMAIL (ddd.md Deployment): a Google login whose VERIFIED email equals ADMIN_EMAIL makes
// that account an ADMIN. Only here, where Google has verified the email: never through password
// registration, whose email nobody has checked. Logs the user id only.
function isAdminEmail(verifiedEmail: string): boolean {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return Boolean(adminEmail) && verifiedEmail.trim().toLowerCase() === adminEmail;
}

async function promoteIfAdminEmail(userId: number, verifiedEmail: string): Promise<void> {
  if (isAdminEmail(verifiedEmail) && (await UserModel.promoteToAdmin(userId))) {
    console.log(`Login with Google: user id ${userId} is now an ADMIN (their verified email is ADMIN_EMAIL).`);
  }
}

export type NewGoogleUser = { sub: string; email: string; name: string };
// What waits in the signed cookie for /login/google/complete: the Google details and the
// page to go to afterwards (already checked with safeNext).
export type PendingGoogleUser = NewGoogleUser & { next: string | null };

export type FinishResult =
  | { code: "login"; userId: number }
  | { code: "new"; profile: NewGoogleUser }
  | { code: "problem"; problem: GoogleProblem };

// Step 2, the callback: the query's state must equal the cookie's (checked first, before
// anything else), then the code is exchanged and the account found, linked or left for the
// "complete your profile" step.
export async function finish(input: {
  state: string | null;
  cookieState: string | undefined;
  code: string | null;
  error: string | null;
}): Promise<FinishResult> {
  const problem = (p: GoogleProblem): FinishResult => ({ code: "problem", problem: p });

  if (!input.state || !input.cookieState || !sameText(input.state, input.cookieState)) return problem("state");
  if (input.error) return problem("cancelled"); // e.g. access_denied: the person said no
  if (!input.code) return problem("failed");
  if (missingSettings().length > 0) return problem("notConfigured");

  let profile: GoogleProfile;
  try {
    profile = await provider.exchangeCode({ code: input.code, redirectUri: redirectUri() });
  } catch (err) {
    const details = err instanceof GoogleAuthProviderError ? err.details : err instanceof Error ? (err.stack ?? err.message) : String(err);
    await logServerError("GoogleAuthService (callback)", err instanceof Error ? err.message : String(err), details);
    return problem("failed");
  }
  if (!profile.emailVerified) return problem("unverified");

  const { byGoogleId, byEmail } = await UserModel.findForGoogle(profile.sub, profile.email);
  if (byGoogleId) {
    await promoteIfAdminEmail(byGoogleId, profile.email); // the email is verified (checked above)
    return { code: "login", userId: byGoogleId };
  }
  if (byEmail) {
    if (byEmail.googleId && byEmail.googleId !== profile.sub) return problem("conflict");
    if (!byEmail.googleId && !(await UserModel.linkGoogle(byEmail.id, profile.sub))) return problem("conflict");
    await promoteIfAdminEmail(byEmail.id, profile.email);
    return { code: "login", userId: byEmail.id };
  }
  return { code: "new", profile: { sub: profile.sub, email: profile.email.toLowerCase(), name: profile.name } };
}

// ---------- The new user's Google details, between the callback and /login/google/complete ----------
// Kept in a cookie as base64url(JSON).signature, signed with HMAC-SHA256 (a key made from the
// client secret), so the browser can't change the email or the Google id. Valid 15 minutes.

function signingKey(): Buffer {
  // The label keeps the old product name on purpose: changing it would invalidate in-flight Google sign-ins.
  return createHmac("sha256", "homecoming-google-pending").update(process.env.GOOGLE_CLIENT_SECRET?.trim() ?? "").digest();
}

function sign(data: string): string {
  return createHmac("sha256", signingKey()).update(data).digest("base64url");
}

export function isConfigured(): boolean {
  return missingSettings().length === 0;
}

export function sealPending(profile: PendingGoogleUser): string {
  const data = Buffer.from(JSON.stringify({ ...profile, exp: Date.now() + PENDING_MINUTES * 60 * 1000 })).toString("base64url");
  return `${data}.${sign(data)}`;
}

// The details in the cookie, or null if it is missing, changed or expired.
export function openPending(value: string | undefined): PendingGoogleUser | null {
  if (!value || !process.env.GOOGLE_CLIENT_SECRET?.trim()) return null;
  const [data, signature, extra] = value.split(".");
  if (!data || !signature || extra !== undefined || !sameText(signature, sign(data))) return null;
  try {
    const { sub, email, name, next, exp } = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (typeof exp !== "number" || exp <= Date.now()) return null;
    if (typeof sub !== "string" || typeof email !== "string" || typeof name !== "string") return null;
    return { sub, email, name, next: typeof next === "string" ? next : null };
  } catch {
    return null;
  }
}

export type CompleteResult =
  | { code: "created"; user: UserAccount }
  | { code: "invalid"; errors: FieldError[] }
  | { code: "conflict"; problem: "emailTaken" | "conflict" }; // registered or linked in the meantime

// The "complete your profile" step (/login/google/complete): makes the account from the form
// (full name, role, graduation year, school; the register rules) and the Google details from
// the signed cookie (email, Google id). No password.
export async function completeProfile(pending: NewGoogleUser, input: Record<string, unknown>): Promise<CompleteResult> {
  try {
    const user = await UserModel.registerWithGoogle(input, { googleId: pending.sub, email: pending.email });
    // pending.email comes from the signed cookie, written only after Google verified it (finish).
    if (isAdminEmail(pending.email) && (await UserModel.promoteToAdmin(user.id))) {
      console.log(`Login with Google: new user id ${user.id} is an ADMIN (their verified email is ADMIN_EMAIL).`);
      return { code: "created", user: { ...user, role: "ADMIN" } };
    }
    return { code: "created", user };
  } catch (err) {
    if (err instanceof RegistrationError) return { code: "invalid", errors: err.errors };
    if (err instanceof ConflictError) return { code: "conflict", problem: err.field === "email" ? "emailTaken" : "conflict" };
    throw err;
  }
}
