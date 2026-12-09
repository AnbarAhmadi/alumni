// Web controller for /forgot-password and /reset-password (Week 11): calls
// PasswordResetService and turns the result into what the forms show. Never a token,
// a hash or a password in what it returns.
import * as PasswordResetService from "@/services/PasswordResetService";
import type { TokenProblem } from "@/services/PasswordResetService";
import { headers } from "next/headers";
import { consume, ipEmailKey, TOO_MANY } from "@/lib/rateLimit";

export type ResetFormState = {
  errors?: Record<string, string>; // the model's message for each invalid field
  values?: Record<string, string>; // what was typed (never a password)
  done?: string; // the success line
  tokenProblem?: TokenProblem; // the link is wrong, expired or used
};

// Plain words for the page (BRAND.md Voice).
export const TOKEN_MESSAGES: Record<TokenProblem, string> = {
  invalid: "This reset link isn't valid. Ask for a new one.",
  expired: "This reset link has expired. Links work for 1 hour. Ask for a new one.",
  used: "This reset link was already used. Ask for a new one.",
};

// Week 11 (ddd.md Rate limiting): 5 requests for this IP and email in 15 minutes.
export async function forgot(formData: FormData): Promise<ResetFormState> {
  const email = String(formData.get("email") ?? "");
  if (consume("forgot", ipEmailKey(await headers(), email)) > 0) return { errors: { email: TOO_MANY }, values: { email } };
  const result = PasswordResetService.requestReset({ email });
  if (result.code === "invalid") return { errors: { email: result.error }, values: { email } };
  return { done: result.message };
}

export function checkToken(token: unknown): Promise<TokenProblem | null> {
  return PasswordResetService.checkToken(token);
}

export async function reset(formData: FormData): Promise<ResetFormState> {
  const result = await PasswordResetService.resetPassword({
    token: String(formData.get("token") ?? ""),
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirmPassword") ?? ""),
  });
  if (result.code === "done") return { done: "Your password was changed. Every device was logged out." };
  if (result.code === "token") return { tokenProblem: result.problem };
  return { errors: Object.fromEntries(result.errors.map((e) => [e.field, e.message])) };
}
