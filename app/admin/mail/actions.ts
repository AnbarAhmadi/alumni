"use server";

import * as AdminMailController from "@/controllers/AdminMailController";
import type { MailFormState } from "@/controllers/AdminMailController";
import { guardForm } from "@/lib/guard";

// The form of /admin/mail (Week 11): send a test mail. Checks its own rule (lib/access.ts: admin only).
export async function adminSendTestMailAction(_state: MailFormState, formData: FormData): Promise<MailFormState> {
  const admin = await guardForm("form adminSendTestMail", "/admin/mail");
  return AdminMailController.sendTest(formData, admin!.fullName);
}
