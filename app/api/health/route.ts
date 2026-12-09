// GET /api/health (ddd.md Deployment): for Docker's HEALTHCHECK and Coolify. Public, no login,
// not rate limited, and it shows no data: 200 {"status":"ok"} when the app runs and the
// database answers, 503 {"status":"error"} when the database check fails. Never cached.
import { databaseIsUp } from "@/lib/prisma";
import { withLogger } from "@/lib/withLogger";

export const GET = withLogger(async () => {
  const headers = { "Cache-Control": "no-store" };
  if (await databaseIsUp()) return Response.json({ status: "ok" }, { headers });
  return Response.json({ status: "error", error: "The database is not reachable." }, { status: 503, headers });
});
