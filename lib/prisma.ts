// One shared Prisma Client for the models, connected to PostgreSQL through the
// pg adapter. DATABASE_URL comes from .env (npm run dev) or from
// docker-compose.yml (inside Docker).
//
// The client is kept on globalThis in development, so Next.js hot reloads reuse
// it instead of opening a new connection pool on every reload.
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client.mts";
import { redactSecrets } from "./redact";

const globalForPrisma = globalThis as typeof globalThis & { prisma?: PrismaClient };

function createClient() {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
}

export const prisma = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// GET /api/health (ddd.md Deployment): whether the database answers a simple `SELECT 1`
// within 3 seconds. Never throws; a failure is logged with one line (the reason, redacted).
export async function databaseIsUp(): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("no answer within 3 s")), 3000);
  });
  try {
    await Promise.race([prisma.$queryRaw`SELECT 1`, timeout]);
    return true;
  } catch (err) {
    // Prisma's message starts with "Invalid `prisma.$queryRaw()` invocation:"; the reason is last.
    const message = err instanceof Error ? (err.message.trim().split("\n").filter((line) => line.trim()).at(-1) ?? "") : String(err);
    console.error(`Health check: the database check failed: ${redactSecrets(message)}`);
    return false;
  } finally {
    clearTimeout(timer);
  }
}
