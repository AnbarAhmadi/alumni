// Development seed: empties all tables (sessions too, so everyone is logged out), then inserts from the factories:
//   40 fake users (ALUMNI or STUDENT by isAlumni, never ADMIN; graduates with career info; all
//   with the DEMO-ONLY password "homecoming-demo", see userFactory.mts; Week 12: in production
//   random passwords instead, and no demo admin, see seedPasswords), the 3 demo accounts
//   admin@, alumni@ and student@homecoming.test (Week 11, same password), 5 fake announcements,
//   2 or 3 job postings for each of the first 10 users (the other 10 get none),
//   30 applications between random users and postings (never the same pair twice).
// Running it again gives the same result (same rows, ids starting at 1 again), never duplicates.
//
// Run with: npx prisma db seed   (configured in prisma.config.ts)
//
// Deployment (SEED_DEMO=true, ddd.md Deployment): the container's start script runs
// `node prisma/seed.mts --only-if-empty`. In that mode it may run with NODE_ENV=production,
// but it never empties anything: inside its transaction it locks the users table, counts the
// users, and stops without a change if there is even one. Otherwise it only inserts.
// Uses Prisma Client with the PostgreSQL adapter, like the app (lib/prisma.ts).
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.mts";
import { buildAnnouncements } from "./factories/announcementFactory.mts";
import { buildApplications } from "./factories/applicationFactory.mts";
import { buildJobPostings } from "./factories/jobPostingFactory.mts";
import { buildDemoAccounts, buildUsers, seedPasswords } from "./factories/userFactory.mts";

const USER_COUNT = 40; // Week 11: enough graduates for the /admin/stats charts
const ANNOUNCEMENT_COUNT = 5;
const USERS_WITH_POSTINGS = 10;
const APPLICATION_COUNT = 30;

const ONLY_IF_EMPTY = process.argv.includes("--only-if-empty");

if (process.env.NODE_ENV === "production" && !ONLY_IF_EMPTY) {
  console.error("Refusing to seed: NODE_ENV is production. The seed deletes all users and announcements.");
  process.exit(1);
}

// `npx prisma db seed` already has the variables from .env (loaded in prisma.config.ts);
// load .env here too so `node prisma/seed.mts` also works on its own.
if (!process.env.DATABASE_URL) {
  try {
    process.loadEnvFile(".env");
  } catch {
    // No .env: handled just below.
  }
}
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL is not set. Copy .env.example to .env first.");
  process.exit(1);
}

// Week 12 (ddd.md Deployment): in production no public password and no demo admin.
const passwords = seedPasswords();
console.log(`Seed passwords: ${passwords.note}.`);

// Every password is hashed here, BEFORE the transaction: bcrypt is slow on a small server CPU,
// and time spent hashing inside a transaction counts against its timeout (Prisma P2028).
const fakeUsers = buildUsers(USER_COUNT, passwords.userHash);
const demoAccounts = passwords.demoHash ? buildDemoAccounts(passwords.demoHash, passwords.demoAdmin) : [];

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

try {
  // One transaction: either the tables are emptied AND filled, or nothing changes.
  const counts = await prisma.$transaction(async (tx) => {
    // Sessions and applications first, then job postings, then the other tables, and the id counters
    // are reset. PostgreSQL only lets a referenced table (users, job_postings) be emptied
    // in the same TRUNCATE as the tables that point to it, so it is one statement.
    if (ONLY_IF_EMPTY) {
      // No other start-up can add users between the count and the inserts (the lock lasts
      // until the transaction ends). Nothing is emptied in this mode.
      await tx.$executeRaw`LOCK TABLE "users" IN EXCLUSIVE MODE`;
      if ((await tx.user.count()) > 0) return null;
    } else {
      await tx.$executeRaw`TRUNCATE TABLE "password_resets", "sessions", "applications", "job_postings", "users", "announcements" RESTART IDENTITY`;
    }

    const users = await tx.user.createManyAndReturn({ data: fakeUsers, select: { id: true } });
    // Week 11: the three demo accounts (admin, alumni, student) after the fake users. They own no
    // postings and made no applications, so the rows below stay the same as before.
    const demo = await tx.user.createMany({ data: demoAccounts });
    const announcements = await tx.announcement.createMany({ data: buildAnnouncements(ANNOUNCEMENT_COUNT) });

    const userIds = users.map((u) => u.id);
    const postings = await tx.jobPosting.createManyAndReturn({
      data: buildJobPostings(userIds.slice(0, USERS_WITH_POSTINGS)),
      select: { id: true, userId: true, createdAt: true },
    });
    const applications = await tx.application.createMany({
      data: buildApplications(userIds, postings, APPLICATION_COUNT),
    });

    return { users: users.length, demo: demo.count, announcements: announcements.count, postings: postings.length, applications: applications.count };
  }, { maxWait: 30_000, timeout: 120_000 }); // a safety net for a very slow server (Prisma's defaults are 2 s and 5 s)

  if (!counts) {
    console.log("Seed skipped: the users table is not empty.");
  } else {
    console.log(
      `Seeded ${counts.users} users and ${counts.demo} demo accounts, ${counts.announcements} announcements, ` +
        `${counts.postings} job postings and ${counts.applications} applications.`,
    );
  }
} catch (err) {
  // The reason only (Prisma's last line): the full message prints the inserted rows, password
  // hashes included, and this output ends up in the server's log.
  const reason = err instanceof Error ? err.message.trim().split("\n").filter((line) => line.trim()).at(-1) : String(err);
  console.error(`The seed failed, nothing was changed: ${reason}`);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
