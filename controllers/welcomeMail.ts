// Week 11: the welcome mail after a successful registration, shared by the /register page
// (UserController) and POST /api/register (ApiUserController). It runs after the answer
// (Next.js after()), through MailService. If it fails or mail isn't set up, registration
// has already succeeded: MailService only logs the failure.
import { after } from "next/server";
import * as MailService from "@/services/MailService";

export function welcomeAfterAnswer(user: { fullName: string; email: string }): void {
  after(async () => {
    try {
      await MailService.sendWelcomeMail(user);
    } catch (err) {
      console.error("Welcome mail failed:", err instanceof Error ? err.message : err);
    }
  });
}
