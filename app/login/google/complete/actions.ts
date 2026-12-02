"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as GoogleAuthController from "@/controllers/GoogleAuthController";
import type { RegisterFormState } from "@/components/RegisterForm";

// Sent back on an error so the form keeps them (never the email: it comes from Google).
const KEPT_FIELDS = ["fullName", "role", "graduationYear", "school"];

// The "complete your profile" form (Week 11). Public (lib/access.ts): the signed Google
// cookie is the check. On success, logged in and a 303 to `next` or the home page.
export async function completeGoogleAction(_state: RegisterFormState, formData: FormData): Promise<RegisterFormState> {
  const result = await GoogleAuthController.complete(formData);
  if (result.code === "expired") redirect("/login?google=expired");
  if (result.code === "conflict") redirect(`/login?google=${result.problem}`);
  if (result.code === "invalid") {
    const values = Object.fromEntries(KEPT_FIELDS.map((name) => [name, String(formData.get(name) ?? "")]));
    return { errors: result.errors, values };
  }
  revalidatePath("/users");
  redirect(result.next ?? "/");
}

// Cancel: forgets the Google details and goes back to /login with a message.
export async function cancelGoogleAction(): Promise<void> {
  await GoogleAuthController.cancel();
  redirect("/login?google=cancelled");
}
