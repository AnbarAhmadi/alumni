// User factory: fake but realistic rows for the users table (see ddd.md and
// prisma/schema.prisma). Only for the development seed: every person is made up,
// and every email ends in @example.com, a domain reserved for examples.
import { randomBytes } from "node:crypto";
import { fakerTR as faker } from "@faker-js/faker";
import bcrypt from "bcryptjs";

// DEMO-ONLY password of every seeded user (Week 10). Development data only: never use it
// for a real account. Hashed with a fixed salt, so every run stores the same hash, and it is
// the same hash the migration 20261125065612_add_user_roles_and_passwords gave existing rows.
export const DEMO_PASSWORD = "homecoming-demo";
const DEMO_SALT = "$2b$10$HomecomingDemoSeedSalt";
const DEMO_PASSWORD_HASH = bcrypt.hashSync(DEMO_PASSWORD, DEMO_SALT);

// ---------- Passwords by environment (Week 12, ddd.md Deployment) ----------
// Development: as before, every seeded user and the 3 demo accounts get "homecoming-demo".
// Production (NODE_ENV=production, a public server): that public password is never used and
// admin@homecoming.test is never created.
//   - The fake users share ONE hash of one random password (32 random bytes, thrown away): nobody
//     knows it, so they are still unguessable, and hashing once is fast on a slow server CPU.
//   - The demo accounts alumni@ and student@ get the DEMO_PASSWORD environment value (at least
//     12 characters, hashed with a random salt). Without it (or too short) they aren't created.
export const MIN_DEMO_PASSWORD_LENGTH = 12;
const BCRYPT_COST = 10; // the same as the app (models/User.ts)

export type SeedPasswords = {
  userHash: () => string; // the hash for a fake user (computed once, then reused)
  demoHash: string | null; // the demo accounts' hash, or null: no demo accounts
  demoAdmin: boolean; // whether admin@homecoming.test is created
  note: string; // for the log: what was chosen, never a password
};

export function seedPasswords(env: NodeJS.ProcessEnv = process.env): SeedPasswords {
  if (env.NODE_ENV !== "production") {
    return { userHash: () => DEMO_PASSWORD_HASH, demoHash: DEMO_PASSWORD_HASH, demoAdmin: true, note: `development: the demo password "${DEMO_PASSWORD}"` };
  }
  const fakeUsersHash = bcrypt.hashSync(randomBytes(32).toString("base64url"), BCRYPT_COST);
  const userHash = () => fakeUsersHash;
  const demoPassword = env.DEMO_PASSWORD ?? "";
  if ([...demoPassword].length < MIN_DEMO_PASSWORD_LENGTH) {
    const why = demoPassword ? `DEMO_PASSWORD is shorter than ${MIN_DEMO_PASSWORD_LENGTH} characters` : "DEMO_PASSWORD is not set";
    return { userHash, demoHash: null, demoAdmin: false, note: `production: random passwords for the fake users; no demo accounts (${why})` };
  }
  return {
    userHash,
    demoHash: bcrypt.hashSync(demoPassword, BCRYPT_COST),
    demoAdmin: false,
    note: "production: random passwords for the fake users; alumni@ and student@homecoming.test with DEMO_PASSWORD; no demo admin",
  };
}

// Fixed seed and reference date, so every run creates exactly the same rows.
const SEED = 2026;
const REF_DATE = new Date("2026-10-01T09:00:00.000Z");
const REF_YEAR = REF_DATE.getUTCFullYear();

const SCHOOLS = [
  "Istanbul University",
  "Istanbul Technical University",
  "Boğaziçi University",
  "Marmara University",
  "Yıldız Technical University",
];

// Career info (Week 11, ddd.md Career info): graduates only. The sectors are the app's fixed
// list (lib/career.ts, copied here because the seed runs outside Next.js); the rest is made up.
// Week 11 (realistic stats): weighted like an MIS class, so most work in IT, banking and
// consulting, but every sector of the list shows up. "Other" is given separately below.
const SECTORS = [
  { value: "Information Technology", weight: 8 },
  { value: "Banking & Finance", weight: 5 },
  { value: "Consulting", weight: 4 },
  { value: "E-commerce & Retail", weight: 3 },
  { value: "Telecommunications", weight: 3 },
  { value: "Manufacturing", weight: 2 },
  { value: "Healthcare", weight: 2 },
  { value: "Education & Research", weight: 2 },
  { value: "Public Sector", weight: 2 },
  { value: "Media & Marketing", weight: 2 },
  { value: "Logistics & Supply Chain", weight: 2 },
  { value: "Non-profit & International Orgs", weight: 1 },
  { value: "Entrepreneurship", weight: 1 },
];
// For the few graduates whose sector is "Other": what they typed in "Your sector".
const OTHER_SECTORS = ["Aviation", "Energy", "Tourism & Hospitality", "Automotive"];
const JOB_TITLES = [
  "Business Analyst", "Software Developer", "Data Analyst", "ERP Consultant", "Product Manager",
  "IT Project Manager", "Systems Analyst", "Information Security Specialist", "Database Administrator",
  "Digital Transformation Specialist", "Business Intelligence Developer", "IT Auditor",
];
// Most graduates stay in Istanbul; some move to other cities, a few abroad.
const CITIES = [
  { value: "Istanbul", weight: 12 },
  { value: "Ankara", weight: 4 },
  { value: "İzmir", weight: 4 },
  { value: "Kocaeli", weight: 2 },
  { value: "Bursa", weight: 2 },
  { value: "Antalya", weight: 1 },
  { value: "Eskişehir", weight: 1 },
  { value: "Berlin", weight: 1 },
  { value: "London", weight: 1 },
  { value: "Amsterdam", weight: 1 },
];
// Made-up employers that several graduates share, so the top companies chart has real tops.
const BIG_EMPLOYERS = ["Anadolu Bank", "Boğaziçi Consulting", "Marmara Telekom", "Atlas Yazılım", "Ege Lojistik"];
const BIOS = [
  "I work on ERP projects and help teams move their processes to new systems.",
  "Data and dashboards are my daily work. Happy to talk to students about analytics careers.",
  "I joined a startup after graduation and now lead a small product team.",
  "I started as an intern in the same company and still learn something new every week.",
  "Information security is my field. Ask me about certificates and the first job.",
  "I moved from development to project management and enjoy working between business and IT.",
];

export type UserSeed = {
  fullName: string;
  email: string;
  age: number | null; // the demo accounts have none, like registered users
  school: string | null;
  isAlumni: boolean;
  graduationYear: number | null;
  role: "ADMIN" | "ALUMNI" | "STUDENT"; // the Faker users are never ADMIN; only the demo admin is
  passwordHash: string;
  currentCompany: string | null;
  jobTitle: string | null;
  city: string | null;
  sector: string | null;
  sectorOther: string | null; // only when sector is "Other"
  linkedinUrl: string | null;
  bio: string | null;
};

const NO_CAREER = { currentCompany: null, jobTitle: null, city: null, sector: null, sectorOther: null, linkedinUrl: null, bio: null };

// "Şükrü Çağlar" -> "sukru.caglar": plain ASCII for the email address.
function emailPart(text: string) {
  return text
    .toLocaleLowerCase("tr")
    .replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i")
    .replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u")
    .normalize("NFD").replace(/[^a-z0-9]/g, "");
}

export function buildUsers(count: number, passwordHash: () => string = () => DEMO_PASSWORD_HASH): UserSeed[] {
  faker.seed(SEED);
  faker.setDefaultRefDate(REF_DATE);
  const usedEmails = new Set<string>();

  const users = Array.from({ length: count }, () => {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();

    // Emails must be unique (ignoring case): add a number if the name is taken.
    const base = `${emailPart(firstName)}.${emailPart(lastName)}`;
    let email = `${base}@example.com`;
    for (let n = 2; usedEmails.has(email); n++) email = `${base}${n}@example.com`;
    usedEmails.add(email);

    // Graduates are older than current students. graduationYear is set only for graduates:
    // Week 11, spread over 2015–2026 (the stats chart), and the age follows from it.
    const isAlumni = faker.datatype.boolean({ probability: 0.6 });
    const graduationYear = isAlumni ? faker.number.int({ min: 2015, max: REF_YEAR }) : null;
    const age =
      graduationYear !== null
        ? REF_YEAR - graduationYear + faker.number.int({ min: 22, max: 24 })
        : faker.number.int({ min: 18, max: 25 });

    // school is optional, so some users have none.
    const school = faker.datatype.boolean({ probability: 0.85 }) ? faker.helpers.arrayElement(SCHOOLS) : null;

    // ALUMNI if they graduated, else STUDENT. The seed makes no ADMIN: see npm run make-admin.
    const role = isAlumni ? "ALUMNI" : "STUDENT";

    return {
      fullName: `${firstName} ${lastName}`, email, age, school, isAlumni, graduationYear,
      role, passwordHash: passwordHash(), ...NO_CAREER, // crypto randomness only: Faker's sequence is unchanged
      linkedinName: `${emailPart(firstName)}-${emailPart(lastName)}`,
    };
  });

  // Career info in a second pass with its own seed. Graduates only; students have none.
  // Week 11 (realistic stats): about 20% of graduates aren't employed yet (no company, job
  // title, sector or work bio); the rest work somewhere, a few in "Other" sectors.
  faker.seed(SEED + 3); // chosen (Week 11) for a believable spread: Istanbul first, IT the biggest sector
  return users.map(({ linkedinName, ...user }) => {
    if (!user.isAlumni) return user;
    const city = faker.helpers.weightedArrayElement(CITIES);
    const linkedinUrl = faker.datatype.boolean({ probability: 0.7 }) ? `https://www.linkedin.com/in/${linkedinName}` : null;
    if (faker.datatype.boolean({ probability: 0.2 })) return { ...user, city, linkedinUrl };

    // About 1 in 16 working graduates is in a sector not on the list ("Other" plus their own words).
    const other = faker.datatype.boolean({ probability: 0.06 }) ? faker.helpers.arrayElement(OTHER_SECTORS) : null;
    const company = faker.datatype.boolean({ probability: 0.35 }) ? faker.helpers.arrayElement(BIG_EMPLOYERS) : faker.company.name();
    return {
      ...user,
      currentCompany: company,
      jobTitle: faker.helpers.arrayElement(JOB_TITLES),
      city,
      sector: other ? "Other" : faker.helpers.weightedArrayElement(SECTORS),
      sectorOther: other,
      linkedinUrl,
      bio: faker.datatype.boolean({ probability: 0.6 }) ? faker.helpers.arrayElement(BIOS) : null,
    };
  });
}

// Three fixed demo accounts (Week 11), one per role, with the same DEMO-ONLY password.
// .test is a domain reserved for testing, so these addresses can't belong to anyone.
// Week 12: the password hash and whether the admin is included come from seedPasswords();
// in production there is never a demo admin.
export function buildDemoAccounts(passwordHash: string = DEMO_PASSWORD_HASH, withAdmin = true): UserSeed[] {
  const base = { age: null, school: "Istanbul University", passwordHash, ...NO_CAREER };
  const admin: UserSeed = { ...base, fullName: "Demo Admin", email: "admin@homecoming.test", role: "ADMIN", isAlumni: false, graduationYear: null };
  return [
    ...(withAdmin ? [admin] : []),
    {
      ...base, fullName: "Demo Alumni", email: "alumni@homecoming.test", role: "ALUMNI", isAlumni: true, graduationYear: 2020,
      currentCompany: "Anatolia Analytics", jobTitle: "Business Analyst", city: "Istanbul", sector: "Information Technology",
      linkedinUrl: "https://www.linkedin.com/in/demo-alumni",
      bio: "A demo graduate account for trying the site. Not a real person.",
    },
    { ...base, fullName: "Demo Student", email: "student@homecoming.test", role: "STUDENT", isAlumni: false, graduationYear: null },
  ];
}
