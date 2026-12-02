import { start } from "@/controllers/GoogleAuthController";
import { withLogger } from "@/lib/withLogger";

// GET /login/google (Week 11): sets the state cookie and sends the browser to Google's sign-in
// page; without the Google settings, back to /login with a message. Public (lib/access.ts).
export const GET = withLogger(start);
