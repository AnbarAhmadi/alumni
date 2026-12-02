import { sendTest } from "@/controllers/ApiMailController";
import { withAuth } from "@/lib/guard";
import { withLogger } from "@/lib/withLogger";

// POST /api/mail/test (Week 11): send a test mail through MailService (Mailtrap sandbox).
// Admin only (lib/access.ts).
export const POST = withLogger(
  withAuth("POST /api/mail/test", async (request: Request, _ctx: unknown, user) => sendTest(request, user!.fullName)),
);
