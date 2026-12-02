"use server";

import * as PasswordResetController from "@/controllers/PasswordResetController";
import type { ResetFormState } from "@/controllers/PasswordResetController";

// The /forgot-password form (Week 11). Public (lib/access.ts), so no guard.
export async function forgotPasswordAction(_state: ResetFormState, formData: FormData): Promise<ResetFormState> {
  return PasswordResetController.forgot(formData);
}
