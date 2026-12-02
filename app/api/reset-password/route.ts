import { reset } from "@/controllers/ApiPasswordResetController";
import { withLogger } from "@/lib/withLogger";

// POST /api/reset-password (Week 11): a valid token and a new password; logs the user out
// everywhere. Public (lib/access.ts), so no withAuth.
export const POST = withLogger(reset);
