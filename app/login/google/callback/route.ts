import { callback } from "@/controllers/GoogleAuthController";
import { withLogger } from "@/lib/withLogger";

// GET /login/google/callback (Week 11): Google sends the browser back here with code and state.
// A wrong or missing state is refused. withLogger logs only the path, never the code or state.
// Public (lib/access.ts): the state cookie is the check.
export const GET = withLogger(callback);
