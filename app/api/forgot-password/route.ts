import { forgot } from "@/controllers/ApiPasswordResetController";
import { withLogger } from "@/lib/withLogger";

// POST /api/forgot-password (Week 11): always the same answer; the reset mail is sent only
// if the account exists. Public (lib/access.ts), so no withAuth.
export const POST = withLogger(forgot);
