// Web controller for Login with Google (Week 11, ddd.md Login with Google): the two routes
// GET /login/google and GET /login/google/callback, and the /login/google/complete page and
// its form. It handles the cookies, the session and the redirects; the rules are in
// services/GoogleAuthService.ts. Never imports the provider.
//
// The routes answer with a 303 redirect: to Google, to `next` or the home page (logged in),
// to /login/google/complete (a new person), or to /login?google=<problem> with a message.
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { safeNext } from "@/lib/access";
import { formDataToObject } from "@/lib/parseBody";
import { createSession } from "@/lib/session";
import { clientIp, consume } from "@/lib/rateLimit";
import { secureCookies, siteUrl } from "@/lib/site";
import * as GoogleAuthService from "@/services/GoogleAuthService";
import { welcomeAfterAnswer } from "./welcomeMail";

// The three cookie names keep the old product name "homecoming" on purpose: renaming them
// would invalidate Google sign-ins that are in progress.
const STATE_COOKIE = "homecoming_google_state";
const NEXT_COOKIE = "homecoming_google_next";
const PENDING_COOKIE = "homecoming_google_pending";

// Every Google cookie is sent only to /login/google... (the routes and the complete page).
// A function, so `secure` is read at runtime: only when APP_URL starts with https:// (lib/site.ts).
function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const, // sent on Google's top-level redirect back to us, not on cross-site posts
    secure: secureCookies(),
    path: "/login/google",
  };
}

// Behind the proxy request.url is the app's own address (http://0.0.0.0:3000), so the
// redirect is built from APP_URL or the forwarded headers (lib/site.ts).
function redirectTo(request: Request, path: string) {
  return NextResponse.redirect(siteUrl(path, request.headers), 303);
}

function loginWithProblem(request: Request, problem: GoogleAuthService.GoogleProblem) {
  return redirectTo(request, `/login?google=${problem}`);
}

// For /login and /register: show the button, or the "isn't set up yet" line instead.
export function isConfigured(): boolean {
  return GoogleAuthService.isConfigured();
}

// GET /login/google?next=...: a new state (and the safe `next`, if any) in cookies for 10
// minutes, then Google.
// Week 11 (ddd.md Rate limiting): 10 starts per IP in 15 minutes, then /login?google=rateLimited.
export async function start(request: Request) {
  if (consume("google", clientIp(request.headers)) > 0) return loginWithProblem(request, "rateLimited");
  const result = GoogleAuthService.start();
  if (result.code === "notConfigured") return loginWithProblem(request, "notConfigured");

  const cookieStore = await cookies();
  const maxAge = GoogleAuthService.STATE_MINUTES * 60;
  cookieStore.set(STATE_COOKIE, result.state, { ...cookieOptions(), maxAge });
  const next = safeNext(new URL(request.url).searchParams.get("next"));
  cookieStore.set(NEXT_COOKIE, next ?? "", { ...cookieOptions(), maxAge: next ? maxAge : 0 });
  return NextResponse.redirect(result.url, 303);
}

// GET /login/google/callback?code=...&state=...: the state and next cookies are used once and
// deleted whatever happens, then the service decides.
export async function callback(request: Request) {
  const query = new URL(request.url).searchParams;
  const cookieStore = await cookies();
  const cookieState = cookieStore.get(STATE_COOKIE)?.value;
  const next = safeNext(cookieStore.get(NEXT_COOKIE)?.value);
  cookieStore.set(STATE_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
  cookieStore.set(NEXT_COOKIE, "", { ...cookieOptions(), maxAge: 0 });

  const result = await GoogleAuthService.finish({
    state: query.get("state"),
    cookieState,
    code: query.get("code"),
    error: query.get("error"),
  });

  if (result.code === "problem") return loginWithProblem(request, result.problem);
  if (result.code === "login") {
    await createSession(result.userId);
    return redirectTo(request, next ?? "/");
  }
  cookieStore.set(PENDING_COOKIE, GoogleAuthService.sealPending({ ...result.profile, next }), {
    ...cookieOptions(),
    maxAge: GoogleAuthService.PENDING_MINUTES * 60,
  });
  return redirectTo(request, "/login/google/complete");
}

// The new person's Google details for /login/google/complete, or null when the signed
// cookie is missing, changed or older than 15 minutes.
export async function pendingProfile(): Promise<GoogleAuthService.PendingGoogleUser | null> {
  return GoogleAuthService.openPending((await cookies()).get(PENDING_COOKIE)?.value);
}

export type CompleteFormResult =
  | { code: "expired" }
  | { code: "created"; next: string | null }
  | { code: "invalid"; errors: Record<string, string> }
  | { code: "conflict"; problem: "emailTaken" | "conflict" };

// The complete form: the account is made from the form and the cookie (never an email from
// the form), the person is logged in and the cookie is deleted.
export async function complete(formData: FormData): Promise<CompleteFormResult> {
  const pending = await pendingProfile();
  if (!pending) return { code: "expired" };

  const result = await GoogleAuthService.completeProfile(pending, formDataToObject(formData));
  if (result.code === "invalid") return { code: "invalid", errors: Object.fromEntries(result.errors.map((e) => [e.field, e.message])) };
  if (result.code === "conflict") {
    await cancel();
    return result;
  }

  await createSession(result.user.id);
  await cancel();
  welcomeAfterAnswer(result.user);
  return { code: "created", next: pending.next };
}

// Cancel (or the end of the step): forgets the Google details.
export async function cancel(): Promise<void> {
  (await cookies()).set(PENDING_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
}

// The message for /login?google=<problem>, or null for an unknown value (ignored).
export function problemMessage(problem: unknown): string | null {
  const messages = GoogleAuthService.GOOGLE_ERRORS;
  return typeof problem === "string" && Object.hasOwn(messages, problem) ? messages[problem as GoogleAuthService.GoogleProblem] : null;
}
