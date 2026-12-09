import { exportCsv } from "@/controllers/ApiUserController";
import { withAuth } from "@/lib/guard";
import { withLogger } from "@/lib/withLogger";

// GET /api/users/export.csv (Week 11, ddd.md CSV export): the directory as CSV, with the same
// filters as GET /api/users and every matching user. Admin only (lib/access.ts).
export const GET = withLogger(withAuth("GET /api/users/export.csv", (request: Request) => exportCsv(request)));
