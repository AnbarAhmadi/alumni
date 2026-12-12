// Password reset service (Week 11, ddd.md Password reset): the app logic of "forgot password"
// and "reset password", for the pages and the API. Uses the models for the data and
// MailService for the mail; it never talks to a mail company itself.
//
// The token is 32 random bytes (base64url). It exists only in the mail's link; the database
// keeps its SHA-256 hash. Valid 1 hour, single use. The token, its hash and the passwords
// are never logged or returned.
import { createHash, randomBytes } from "node:crypto";
import { after } from "next/server";
import { PasswordResetModel } from "@/models/PasswordReset";
import { hashNewPassword, RegistrationError, UserModel, type FieldError } from "@/models/User";
import { nullCharMessage } from "@/lib/nullChar";
import * as MailService from "./MailService";

const TOKEN_MINUTES = 60;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TOKEN_FORMAT = /^[A-Za-z0-9_-]{43}$/; // 32 bytes in base64url

// The one answer to every valid forgot-password request, whether or not the account exists.
export const NEUTRAL_MESSAGE = "If this email has an account, we sent a link.";
export const RESET_DONE = "Your password was changed. Log in with your new password.";

export const TOKEN_ERRORS = {
  invalid: "This reset link isn't valid.",
  expired: "This reset link has expired.",
  used: "This reset link was already used.",
} as const;
export type TokenProblem = keyof typeof TOKEN_ERRORS;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export type ForgotResult = { ok: true; code: "accepted"; message: string } | { ok: false; code: "invalid"; error: string; field: "email" };

// Forgot password: checks the email's format only, then ALWAYS gives the neutral answer.
// The lookup, the token and the mail run after the answer is sent (Next.js after()), so
// neither the answer nor its timing tells whether the account exists.
export function requestReset(input: { email?: unknown }): ForgotResult {
  const email = typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";
  if (email.includes("\u0000")) return { ok: false, code: "invalid", error: nullCharMessage("email"), field: "email" };
  if (!email) return { ok: false, code: "invalid", error: '"email" is required.', field: "email" };
  if (!EMAIL.test(email)) return { ok: false, code: "invalid", error: '"email" must be a valid email address.', field: "email" };

  after(async () => {
    try {
      const user = await UserModel.findContactByEmail(email);
      if (!user) return;
      const token = randomBytes(32).toString("base64url");
      await PasswordResetModel.create({
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + TOKEN_MINUTES * 60 * 1000),
      });
      const link = `${MailService.appUrl() || "http://localhost:3000"}/reset-password?token=${encodeURIComponent(token)}`;
      await MailService.sendPasswordResetMail(user, link); // a failure is logged there, never the link
    } catch (err) {
      console.error("PasswordResetService.requestReset failed after the answer:", err instanceof Error ? err.message : err);
    }
  });
  return { ok: true, code: "accepted", message: NEUTRAL_MESSAGE };
}

// Whether a token can still be used (for the /reset-password page before the form is sent).
export async function checkToken(token: unknown): Promise<TokenProblem | null> {
  if (typeof token !== "string" || !TOKEN_FORMAT.test(token)) return "invalid";
  const row = await PasswordResetModel.findByTokenHash(hashToken(token));
  if (!row) return "invalid";
  if (row.usedAt) return "used";
  if (row.expiresAt.getTime() <= Date.now()) return "expired";
  return null;
}

export type ResetResult =
  | { ok: true; code: "done"; message: string }
  | { ok: false; code: "token"; problem: TokenProblem; error: string }
  | { ok: false; code: "password"; errors: FieldError[] };

// Reset password: a valid token and a new password (8+ characters, confirmed). On success the
// new hash is stored, the token is used, and every session of the user is deleted.
export async function resetPassword(input: { token?: unknown; password?: unknown; confirmPassword?: unknown }): Promise<ResetResult> {
  const tokenFail = (problem: TokenProblem): ResetResult => ({ ok: false, code: "token", problem, error: TOKEN_ERRORS[problem] });

  const token = input?.token;
  const problem = await checkToken(token);
  if (problem) return tokenFail(problem);
  const row = (await PasswordResetModel.findByTokenHash(hashToken(token as string)))!;

  let passwordHash: string;
  try {
    passwordHash = await hashNewPassword({ password: input.password, confirmPassword: input.confirmPassword });
  } catch (err) {
    if (err instanceof RegistrationError) return { ok: false, code: "password", errors: err.errors };
    throw err;
  }

  // Used or expired in the meantime (e.g. two requests at once): refused, nothing changed.
  if (!(await PasswordResetModel.redeem(row.id, row.userId, passwordHash))) return tokenFail("used");
  return { ok: true, code: "done", message: RESET_DONE };
}
