"use server";

import * as PasswordResetController from "@/controllers/PasswordResetController";
import type { ResetFormState } from "@/controllers/PasswordResetController";

// The /reset-password form (Week 11). Public (lib/access.ts), so no guard: the token is the check.
export async function resetPasswordAction(_state: ResetFormState, formData: FormData): Promise<ResetFormState> {
  return PasswordResetController.reset(formData);
}
