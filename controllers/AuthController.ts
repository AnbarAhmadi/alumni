// Web controller for the /login form, the Log out button and the header (Week 10).
// Same model function and session helper as the API (ApiAuthController); returns
// a result object instead of an HTTP response.
import { UserModel, ValidationError, type UserAccount } from "@/models/User";
import { formDataToObject } from "@/lib/parseBody";
import { currentUser as cachedCurrentUser } from "@/lib/guard";
import { headers } from "next/headers";
import { createSession, destroySession } from "@/lib/session";
import { blockedFor, clear, hit, ipEmailKey, TOO_MANY } from "@/lib/rateLimit";
import { LOGIN_FAILED } from "./ApiAuthController";
import type { Result } from "./UserController";

// Logs in with the form's email and password and starts a session.
// A missing field names the field; anything else gives the one generic error.
// Week 11 (ddd.md Rate limiting): 5 failed logins for this IP and email in 15 minutes block it.
export async function login(formData: FormData): Promise<Result<UserAccount>> {
  try {
    const input = formDataToObject(formData);
    const key = ipEmailKey(await headers(), input.email);
    if (blockedFor("login", key) > 0) return { ok: false, error: TOO_MANY };

    const user = await UserModel.authenticate(input);
    if (!user) {
      hit("login", key); // only a failed login counts
      return { ok: false, error: LOGIN_FAILED };
    }
    clear("login", key);
    await createSession(user.id);
    return { ok: true, data: user };
  } catch (err) {
    if (err instanceof ValidationError) return { ok: false, error: err.message, field: err.field };
    throw err;
  }
}

// Logs in a user who has just registered (no password check needed: they just set it).
export async function startSession(userId: number): Promise<void> {
  await createSession(userId);
}

export async function logout(): Promise<void> {
  await destroySession();
}

// The logged-in user for the header, or null. The same lookup as the access guard,
// done once per request (lib/guard.ts currentUser).
export async function currentUser(): Promise<UserAccount | null> {
  return cachedCurrentUser();
}
