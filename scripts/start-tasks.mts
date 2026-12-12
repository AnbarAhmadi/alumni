// Start-up tasks of the production container (ddd.md Deployment), run by docker-start.sh
// before the app starts, in /app/tools (the Prisma CLI, the migrations, the seed and this file):
//   1. `prisma migrate deploy`: applies the migrations that aren't applied yet (never resets).
//   2. SEED_DEMO=true: the demo seed, ONLY when the users table is empty (checked here, and
//      again by the seed itself inside its transaction).
//   3. ADMIN_EMAIL set: that user becomes an ADMIN, but ONLY if the account has signed in with
//      Google (googleId set, so Google verified the email) or already is an ADMIN. A
//      password-only account is never promoted: anybody could have registered that email.
//      (A Google login with that VERIFIED email also gives ADMIN, see GoogleAuthService.ts.)
// A failed migration (or ADMIN_EMAIL step) stops the container with exit code 1, so the app never
// runs on an old schema. The demo seed is optional: if it fails, the error is logged and the app
// starts anyway (it is tried again at the next start, while the users table is still empty).
// Logs never show DATABASE_URL, passwords or emails: only user ids and counts.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.mts";

const TOOLS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function say(message: string) {
  console.log(`[start] ${message}`);
}

function fail(message: string): never {
  console.error(`[start] ${message}`);
  process.exit(1);
}

function run(what: string, args: string[]) {
  const result = spawnSync(process.execPath, args, { cwd: TOOLS_DIR, stdio: "inherit", env: process.env });
  if (result.status !== 0) fail(`${what} failed (exit code ${result.status ?? result.signal}). The app was not started.`);
}

if (!process.env.DATABASE_URL?.trim()) fail("DATABASE_URL is not set. Enter it in the environment (Coolify: Environment Variables).");

// 1. Migrations
say("Applying database migrations (prisma migrate deploy)...");
run("prisma migrate deploy", [path.join(TOOLS_DIR, "node_modules/prisma/build/index.js"), "migrate", "deploy"]);

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

// The demo seed never stops the start: it only logs what went wrong (never a secret).
async function seedDemo() {
  try {
    const users = await prisma.user.count();
    if (users > 0) {
      say(`SEED_DEMO=true, but the users table has ${users} users: the demo seed is skipped (it never runs when users exist).`);
      return;
    }
    say("SEED_DEMO=true and the users table is empty: running the demo seed...");
    const result = spawnSync(process.execPath, [path.join(TOOLS_DIR, "prisma/seed.mts"), "--only-if-empty"], {
      cwd: TOOLS_DIR,
      stdio: "inherit",
      env: process.env,
      timeout: 300_000, // a hung seed must not keep the app from starting
    });
    if (result.status !== 0) {
      console.error(`[start] ERROR: the demo seed failed (exit code ${result.status ?? result.signal}). Starting the app without demo data.`);
    }
  } catch (err) {
    const reason = err instanceof Error ? err.message.trim().split("\n").filter((line) => line.trim()).at(-1) : String(err);
    console.error(`[start] ERROR: the demo seed step failed: ${reason}. Starting the app without demo data.`);
  }
}

try {
  // 2. Demo seed, only into an empty users table (optional)
  if (process.env.SEED_DEMO?.trim().toLowerCase() === "true") await seedDemo();

  // 3. ADMIN_EMAIL: promote an existing user
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (adminEmail) {
    const user = await prisma.user.findUnique({ where: { email: adminEmail }, select: { id: true, role: true, googleId: true } });
    if (!user) {
      say("ADMIN_EMAIL: no user has this email yet. They become an ADMIN when they log in with Google with this verified email.");
    } else if (user.role === "ADMIN") {
      say(`ADMIN_EMAIL: user id ${user.id} is already an ADMIN.`);
    } else if (!user.googleId) {
      say(
        `ADMIN_EMAIL: user id ${user.id} has never signed in with Google (password only), so it is NOT promoted. ` +
          "Log in with Google with this email: Google verifies it, and the account becomes an ADMIN.",
      );
    } else {
      await prisma.user.update({ where: { id: user.id }, data: { role: "ADMIN" } });
      say(`ADMIN_EMAIL: user id ${user.id} is now an ADMIN (was ${user.role}).`);
    }
  }
} catch (err) {
  // One line only (Prisma's messages can hold a query's arguments): the reason, which is last.
  const reason = err instanceof Error ? err.message.trim().split("\n").filter((line) => line.trim()).at(-1) : String(err);
  fail(`A start-up task failed: ${reason}`);
} finally {
  await prisma.$disconnect();
}
say("Start-up tasks done.");
