# Database Design Document

**Alumnest — Management Information Systems Department, Istanbul University**

Back to [README.md](README.md)

> This document describes the **database design** for six tables: `users` and `announcements`, `job_postings` and `applications`, `sessions` (Week 10, migration `20261125071955_add_sessions`) and `password_resets` (Week 11, migration `20261202154135_add_password_resets`). All six exist in the database; `job_postings` and `applications` were added in Week 6 by the migration `20261021223924_add_job_postings_applications`. Week 10 added `role` and `passwordHash` to `users` and made `age` optional (migration `20261125065612_add_user_roles_and_passwords`), with the register page and `POST /api/register`. Some parts of the design are not in the code yet (for example the role permissions, which wait for login); the **Status in the code** column of section 3 shows this for every field, and the last section, **Differences between this design and the current code**, lists every place where the design and the code don't match.
>
> **The app uses the database.** `models/User.ts`, `models/Announcement.ts`, `models/JobPosting.ts` and `models/Application.ts` read and write the PostgreSQL tables through Prisma Client (`lib/prisma.ts`). `npx prisma db seed` fills the tables with fake development data. The app's API and forms still use some older field names, which the model maps to the columns (see the Differences section).

---

## 🗄️ 1. DBMS

| | |
| --- | --- |
| **DBMS** | PostgreSQL |
| **Version** | **17.11**, fixed by the exact image tag `postgres:17.11-alpine` in `docker-compose.yml` |
| **Where it runs** | In a Docker container (see section 5) |

Why PostgreSQL:

1. **Relational data.** Users and announcements are records with fixed fields, a primary key and a unique email. That is exactly what tables, keys and constraints are for.
2. **Free and open source.** There are no license costs for the university or the students, and it runs the same on every laptop through Docker.
3. **Reliable.** It has transactions, strict data types and constraints (`NOT NULL`, `UNIQUE`), so bad data is stopped by the database as well as by the app.
4. **Works with Prisma and Supabase.** Prisma Migrate already builds the tables (section 7), and Supabase, the hosted option in the README's plans, is also PostgreSQL. A move to hosting later would not need a different DBMS.
5. **Fits users and announcements.** It has the types the design needs: `text`, `integer`, `boolean` and `timestamptz` for dates with a time zone.

---

## 📋 2. Tables and fields

Types are PostgreSQL types. "Required" means `NOT NULL`. Section 3 shows which fields already exist in the code.

### `users`

**Primary key:** `id`.

| Field | Type (PostgreSQL) | Required | Unique | Default |
| --- | --- | --- | --- | --- |
| `id` | `integer` (`SERIAL`) | Yes | Yes (primary key) | Next number from the sequence (`users_id_seq`) |
| `fullName` | `text` | Yes | No | — |
| `email` | `text` | Yes | **Yes** (`users_email_key`) | — |
| `age` | `integer` | No (since Week 10) | No | `NULL` |
| `school` | `text` | No | No | `NULL` |
| `isAlumni` | `boolean` | Yes | No | `false` |
| `graduationYear` | `integer` | No | No | `NULL` |
| `role` (Week 10) | `Role` (PostgreSQL enum: `ADMIN`, `ALUMNI`, `STUDENT`) | Yes | No | `'STUDENT'` |
| `passwordHash` (Week 10) | `text` | No (since Week 11) | No | `NULL` for an account made with Google; else a bcrypt hash, never the password |
| `googleId` (Week 11) | `text` | No | **Yes** (`users_googleId_key`) | `NULL` (Google's stable user id, `sub`, once the account is linked) |
| `currentCompany` (Week 11, career) | `text` | No | No | `NULL` |
| `jobTitle` (Week 11, career) | `text` | No | No | `NULL` |
| `city` (Week 11, career) | `text` | No | No | `NULL` |
| `sector` (Week 11, career) | `text` | No | No | `NULL` (one of the 14 sectors, see Career info) |
| `sectorOther` (Week 11, career) | `text` | No | No | `NULL` (only when `sector` is `Other`; at most 60 characters) |
| `linkedinUrl` (Week 11, career) | `text` | No | No | `NULL` |
| `bio` (Week 11, career) | `text` | No | No | `NULL` (at most 500 characters) |

`passwordHash` and `googleId` (Week 11) must **never appear in any API or page output** (see the Data Access Rule).

### `announcements`

**Primary key:** `id`.

| Field | Type (PostgreSQL) | Required | Unique | Default |
| --- | --- | --- | --- | --- |
| `id` | `integer` (`SERIAL`) | Yes | Yes (primary key) | Next number from the sequence (`announcements_id_seq`) |
| `title` | `text` | Yes | No | — |
| `message` | `text` | Yes | No | — |
| `postedAt` | `timestamptz(3)` | Yes | No | `now()` (the moment the row is inserted) |

### `job_postings`

**Primary key:** `id`. **Foreign key:** `userId` → `users.id`, `ON DELETE CASCADE` (see Delete rules in the Relationships section).

| Field | Type (PostgreSQL) | Required | Unique | Default |
| --- | --- | --- | --- | --- |
| `id` | `integer` (`SERIAL`) | Yes | Yes (primary key) | Next number from the sequence (`job_postings_id_seq`) |
| `userId` | `integer` | Yes | No | — (foreign key to `users.id`: the user who posted it) |
| `title` | `text` | Yes | No | — |
| `company` | `text` | Yes | No | — |
| `city` | `text` | No | No | `NULL` |
| `description` | `text` (long text, no length limit) | No | No | `NULL` |
| `createdAt` | `timestamptz(3)` | Yes | No | `now()` (set by the database) |

### `applications`

**Primary key:** `id`. **Foreign keys:** `userId` → `users.id` and `jobPostingId` → `job_postings.id`, both `ON DELETE CASCADE`. **Unique pair:** (`userId`, `jobPostingId`), so a user can apply to a posting only once.

| Field | Type (PostgreSQL) | Required | Unique | Default |
| --- | --- | --- | --- | --- |
| `id` | `integer` (`SERIAL`) | Yes | Yes (primary key) | Next number from the sequence (`applications_id_seq`) |
| `userId` | `integer` | Yes | **Yes, together with `jobPostingId`** (`applications_userId_jobPostingId_key`) | — (foreign key to `users.id`: the user who applies) |
| `jobPostingId` | `integer` | Yes | **Yes, together with `userId`** | — (foreign key to `job_postings.id`) |
| `status` | `text` | Yes | No | `'applied'` |
| `createdAt` | `timestamptz(3)` | Yes | No | `now()` (set by the database) |

### `sessions` (Week 10)

**Primary key:** `id`. **Foreign key:** `userId` → `users.id`, `ON DELETE CASCADE`. **Unique:** `tokenHash` (`sessions_tokenHash_key`).

| Field | Type (PostgreSQL) | Required | Unique | Default |
| --- | --- | --- | --- | --- |
| `id` | `integer` (`SERIAL`) | Yes | Yes (primary key) | Next number from the sequence (`sessions_id_seq`) |
| `tokenHash` | `text` | Yes | **Yes** (`sessions_tokenHash_key`) | — (the SHA-256 hash of the session token, never the token) |
| `userId` | `integer` | Yes | No | — (foreign key to `users.id`: the logged-in user) |
| `expiresAt` | `timestamptz(3)` | Yes | No | — (set by the app: 7 days after login) |
| `createdAt` | `timestamptz(3)` | Yes | No | `now()` (set by the database) |

### `password_resets` (Week 11)

**Primary key:** `id`. **Foreign key:** `userId` → `users.id`, `ON DELETE CASCADE`. **Unique:** `tokenHash` (`password_resets_tokenHash_key`).

| Field | Type (PostgreSQL) | Required | Unique | Default |
| --- | --- | --- | --- | --- |
| `id` | `integer` (`SERIAL`) | Yes | Yes (primary key) | Next number from the sequence (`password_resets_id_seq`) |
| `userId` | `integer` | Yes | No | — (foreign key to `users.id`: whose password may be reset) |
| `tokenHash` | `text` | Yes | **Yes** (`password_resets_tokenHash_key`) | — (the SHA-256 hash of the reset token, never the token) |
| `expiresAt` | `timestamptz(3)` | Yes | No | — (set by the app: 1 hour after the request) |
| `usedAt` | `timestamptz(3)` | No | No | `NULL` (set when the token is used; a used token never works again) |
| `createdAt` | `timestamptz(3)` | Yes | No | `now()` (set by the database) |

---

## 🧩 3. Fields in the design

"Exists" means the field is in the app's model (`models/*.ts`, the API and the forms) **and** in `prisma/schema.prisma` and the `init` migration. The database follows this design exactly; the app's model does not yet use every field, and uses older names for two of them. Rules marked "model" are checked in the TypeScript model today; see the Validation rules section below.

### `users`

| Field | Meaning | Rules | Example | Status in the code |
| --- | --- | --- | --- | --- |
| `id` | Number that identifies the user | Generated, never sent by the client | `1` | Exists |
| `fullName` | The person's full name | Not empty after trimming (model) | `Ayşe Yılmaz` | Exists |
| `email` | Contact email | Valid format (model); stored in lowercase; unique (database index `users_email_key`, so a duplicate gives `409`) | `ayse.yilmaz@example.com` | Exists |
| `age` | Age in years | Whole number greater than 0 (model). Required by `POST`/`PUT /api/users` and the `/users` form; optional in the database since Week 10, because the register page doesn't ask for it (registered users have none, and the API leaves the key out) | `24` | Exists |
| `school` | School or university, optional | Not empty if sent (model) | `Istanbul University` | Exists |
| `isAlumni` | **New.** `true` if the person is a graduate, `false` if not | `true` or `false`; `false` when not given | `true` | In the schema and the `init` migration; shown read-only on the `/users` pages (an "Alumni" badge, Week 9); set to `true` by register for `ALUMNI` (Week 10); not in `/api/users` or the `/users` forms (users created there get `false`) |
| `graduationYear` | **New.** The year the person graduated, optional | Whole number if given. On register: required for `ALUMNI`, 4 digits, 1950 to the current year; not allowed for `STUDENT` (see Register rules) | `2023` | In the schema and the `init` migration; shown read-only on the `/users` pages (Week 9); set by register (Week 10); not in `/api/users` or the `/users` forms (users created there get no year) |
| `role` | What the user may do on the site: `ADMIN`, `ALUMNI` or `STUDENT` (see the Roles section) | One of the three values; `STUDENT` when not given. Register accepts only `ALUMNI` or `STUDENT` | `ALUMNI` | **Exists (Week 10):** in the schema and the migration `20261125065612_add_user_roles_and_passwords`; set by register and returned by `POST /api/register`. Users created by `/api/users` or the `/users` form get `STUDENT`. Not shown on the pages or in `/api/users` yet, and not enforced (see Roles) |
| `passwordHash` | A bcrypt hash of the user's password, used to check the password at login | Required. Made by the app from the password with `bcryptjs` (cost 10); the password itself is never stored. **Never returned** by the API, never shown on a page and never logged | `$2b$10$…` (a 60-character bcrypt hash) | **Exists (Week 10):** in the schema and the migration; written by `UserModel.register`, read only by `UserModel.authenticate` to compare it, never returned. Users created by `/api/users` or the `/users` form get the hash of a random password that nobody knows (they can't log in until a password reset exists). **Optional since Week 11:** empty for an account made with Google; such an account can't log in with a password (the same generic error) until it sets one with Forgot password |
| `googleId` (Week 11) | Google's stable id for the person (the `sub` claim), set when the account is linked to Google | Unique; never changes for a Google account; never shown or returned | `109876543210987654321` | **Exists (Week 11):** migration `20261202180701_add_google_login`; read and set only by `UserModel.findForGoogle` and `linkGoogle` (see Login with Google) |
| `currentCompany` | Where the person works now | Optional; trimmed; 1–100 characters; empty clears it | `Trendyol` | **Exists (Week 11):** see Career info |
| `jobTitle` | Their job title | Optional; trimmed; 1–100 characters | `Business Analyst` | **Exists (Week 11)** |
| `city` | The city they work or live in | Optional; trimmed; 1–80 characters | `Istanbul` | **Exists (Week 11)** |
| `sector` | The sector they work in | Optional; one of the 14 sectors (Career info), or the value already saved | `Information Technology` | **Exists (Week 11)** |
| `sectorOther` | Their own sector, when `sector` is `Other` | Required when `sector` is `Other`; trimmed; 1–60 characters; cleared when `sector` is anything else | `Aviation` | **Exists (Week 11):** migration `20261208140000_add_sector_other` |
| `linkedinUrl` | Their LinkedIn profile | Optional; trimmed; at most 200 characters; an `https://` address on `linkedin.com` or one of its subdomains (`www.`, `tr.`) | `https://www.linkedin.com/in/ayse-yilmaz` | **Exists (Week 11)** |
| `bio` | A few lines about them | Optional; trimmed; at most 500 characters (counted in Unicode characters); line breaks kept | `I work on ERP projects…` | **Exists (Week 11)** |

### `announcements`

| Field | Meaning | Rules | Example | Status in the code |
| --- | --- | --- | --- | --- |
| `id` | Number that identifies the announcement | Generated, never sent by the client | `1` | Exists |
| `title` | Short headline | Not empty after trimming (model) | `Mentors wanted` | Exists |
| `message` | The announcement's body | Not empty after trimming | `We are looking for graduates…` | In the schema and the `init` migration; the app's API and forms call it `content`, and the model maps `content` ↔ `message` |
| `postedAt` | When the announcement was posted | Set automatically, never sent by the client | `2026-10-07T08:15:00.000Z` | In the schema and the `init` migration; the app's API calls it `createdAt` (an ISO string), and the model maps `createdAt` ↔ `postedAt` |

The app's announcement type still has an optional `author` field. It is **not part of this design** and has no column, so the model validates it when it is sent but never stores or returns it. See the Differences section.

### `job_postings`

| Field | Meaning | Rules | Example | Status in the code |
| --- | --- | --- | --- | --- |
| `id` | Number that identifies the posting | Generated by the database | `1` | In the database (`20261021223924_add_job_postings_applications`) and `models/JobPosting.ts`; API `/api/users/:id/jobs` (list and create); shown (read-only) on the `/users/:id` page and, the newest 3, on the homepage |
| `userId` | The user who posted the job | Must be the id of an existing user | `3` | In the database (`20261021223924_add_job_postings_applications`) and `models/JobPosting.ts`; API `/api/users/:id/jobs` (list and create); shown (read-only) on the `/users/:id` page and, the newest 3, on the homepage |
| `title` | The job title | Required; not empty after trimming; **at most 120 characters** after trimming (model) | `Junior Data Analyst` | In the database (`20261021223924_add_job_postings_applications`) and `models/JobPosting.ts`; API `/api/users/:id/jobs` (list and create); shown (read-only) on the `/users/:id` page and, the newest 3, on the homepage |
| `company` | The company that offers the job | Required; not empty after trimming (model); no length limit | `Example Analytics A.Ş.` | In the database (`20261021223924_add_job_postings_applications`) and `models/JobPosting.ts`; API `/api/users/:id/jobs` (list and create); shown (read-only) on the `/users/:id` page and, the newest 3, on the homepage |
| `city` | Where the job is, optional | Optional; if sent, not empty after trimming (model) | `Istanbul` | In the database (`20261021223924_add_job_postings_applications`) and `models/JobPosting.ts`; API `/api/users/:id/jobs` (list and create); shown (read-only) on the `/users/:id` page and, the newest 3, on the homepage |
| `description` | A longer description of the job, optional | Optional; if sent, not empty after trimming (model); long text, no length limit | `Two days a week in the office…` | In the database (`20261021223924_add_job_postings_applications`) and `models/JobPosting.ts`; API `/api/users/:id/jobs` (list and create); shown (read-only) on the `/users/:id` page and, the newest 3, on the homepage |
| `createdAt` | When the posting was created | Set by the database, never sent by the client | `2026-10-20T09:00:00.000Z` | In the database (`20261021223924_add_job_postings_applications`) and `models/JobPosting.ts`; API `/api/users/:id/jobs` (list and create); shown (read-only) on the `/users/:id` page and, the newest 3, on the homepage |

**Validation rules for `job_postings` (Week 7)** (checked in `models/JobPosting.ts`; a broken rule gives `400` with `{ "error": "...", "field": "..." }`):

- `title`: required, at most **120 characters** after trimming (counted as Unicode characters, like PostgreSQL does). A longer title gives `"title" must be at most 120 characters.`
- `company`: required; not empty after trimming; no length limit.
- `city` and `description`: optional. If sent, they must be non-empty strings.

The 120-character limit is checked **only by the app**. The `title` column is still `text` with no length limit (no migration was made for it).

### `applications`

| Field | Meaning | Rules | Example | Status in the code |
| --- | --- | --- | --- | --- |
| `id` | Number that identifies the application | Generated by the database | `1` | In the database (`20261021223924_add_job_postings_applications`) and `models/Application.ts`; API `POST`/`GET /api/jobs/:id/applications`, `GET /api/users/:id/applications`; no pages yet |
| `userId` | The user who applies | Always the logged-in user (Week 10): taken from the session, never from the request body | `5` | In the database (`20261021223924_add_job_postings_applications`) and `models/Application.ts`; API `POST`/`GET /api/jobs/:id/applications`, `GET /api/users/:id/applications`; no pages yet |
| `jobPostingId` | The posting applied to | Must be the id of an existing posting; a user can apply to the same posting only once | `1` | In the database (`20261021223924_add_job_postings_applications`) and `models/Application.ts`; API `POST`/`GET /api/jobs/:id/applications`, `GET /api/users/:id/applications`; no pages yet |
| `status` | Where the application stands | Text. Always `applied` when the application is made (Week 10: a status sent with it is ignored). Only the posting's owner or an admin may change it, with `PATCH /api/applications/:id`; any non-empty text, as other values are not decided yet. | `applied` | In the database (`20261021223924_add_job_postings_applications`) and `models/Application.ts`; API `POST`/`GET /api/jobs/:id/applications`, `GET /api/users/:id/applications`; no pages yet |
| `createdAt` | When the user applied | Set by the database, never sent by the client | `2026-10-21T14:30:00.000Z` | In the database (`20261021223924_add_job_postings_applications`) and `models/Application.ts`; API `POST`/`GET /api/jobs/:id/applications`, `GET /api/users/:id/applications`; no pages yet |

### `sessions`

One row per logged-in browser or client. See the **Login and sessions** section.

| Field | Meaning | Rules | Example | Status in the code |
| --- | --- | --- | --- | --- |
| `id` | Number that identifies the session | Generated by the database | `1` | In the database (`20261125071955_add_sessions`) and `models/Session.ts`; used by `lib/session.ts` |
| `tokenHash` | The SHA-256 hash (hex) of the session token in the cookie | The token is 32 random bytes, base64url; only its hash is stored, so a copy of the table can't be used to log in. Never returned, shown or logged | `9f86d0…` (64 hex characters) | In the database (`20261125071955_add_sessions`, unique index `sessions_tokenHash_key`) and `models/Session.ts`; never selected for an answer |
| `userId` | The user who logged in | Must be the id of an existing user | `1` | In the database (`20261125071955_add_sessions`) and `models/Session.ts`; used by `lib/session.ts` |
| `expiresAt` | When the session stops working | 7 days after login. An expired session is rejected and its row deleted | `2026-12-02T09:00:00.000Z` | In the database (`20261125071955_add_sessions`) and `models/Session.ts`; used by `lib/session.ts` |
| `createdAt` | When the user logged in | Set by the database | `2026-11-25T09:00:00.000Z` | In the database (`20261125071955_add_sessions`) and `models/Session.ts`; used by `lib/session.ts` |

### `password_resets` (Week 11)

One row per reset request. See the **Password reset** section.

| Field | Meaning | Rules | Example | Status in the code |
| --- | --- | --- | --- | --- |
| `id` | Number that identifies the request | Generated by the database | `1` | In the database (`20261202154135_add_password_resets`) and `models/PasswordReset.ts` |
| `userId` | Whose password may be reset | Must be the id of an existing user | `3` | Same |
| `tokenHash` | The SHA-256 hash (hex) of the token in the mail's link | The token is 32 random bytes, base64url; only its hash is stored. Never returned, shown or logged | `9f86d0…` (64 hex characters) | Same; unique index `password_resets_tokenHash_key` |
| `expiresAt` | When the token stops working | 1 hour after the request | `2026-12-02T16:00:00.000Z` | Same |
| `usedAt` | When the token was used | Empty until used; a used token never works again | `2026-12-02T15:20:00.000Z` | Same |
| `createdAt` | When the reset was asked for | Set by the database | `2026-12-02T15:00:00.000Z` | Same |

---

## 🏷️ 4. Naming rules

These rules describe what `prisma/schema.prisma` and the `init` migration already do, and set the rule for new tables and fields.

| Rule | What the real schema does | Rule going forward |
| --- | --- | --- |
| **Table names** | Lowercase plural, set with `@@map`: `@@map("users")`, `@@map("announcements")` | Lowercase, plural, English. Two words would be joined with `_` (for example `event_registrations`). |
| **Prisma model names** | Singular PascalCase: `User`, `Announcement` | Same: one model per table, singular, PascalCase |
| **Column names** | camelCase, exactly the same as the model's field names, with no `@map` (`fullName`, `postedAt`). PostgreSQL stores them in double quotes (`"fullName"`). | Same: camelCase and identical to the TypeScript field, so one name is used everywhere (model, API JSON, database) |
| **Primary key** | A column called `id`, `integer` (`SERIAL`, Prisma `@default(autoincrement())`), constraint `<table>_pkey` | Same for every table |
| **Unique index** | Prisma's default name `<table>_<column>_key` (`users_email_key`) | Keep Prisma's default names; for a pair of columns `<table>_<column1>_<column2>_key` (`applications_userId_jobPostingId_key`) |
| **Booleans** | `isAlumni` | Start with `is` or `has` and read as a yes/no question: `isAlumni` |
| **Enums** (Week 10) | `enum Role` (PostgreSQL type `"Role"`) with `ADMIN`, `ALUMNI`, `STUDENT`, used by `users.role` | Prisma `enum` with a singular PascalCase name, which is also the PostgreSQL type name (`Role`); values in `UPPER_CASE` English (`ADMIN`, `ALUMNI`, `STUDENT`); the column is named after what it holds, in camelCase (`role`) |
| **Secrets** (Week 10) | `users.passwordHash`, `sessions.tokenHash`, `password_resets.tokenHash` (Week 11) | Never store a secret itself, only its hash; the column name says so and ends in `Hash` (`passwordHash`) |
| **Dates and times** | `postedAt`, type `timestamptz(3)` | Type `timestamptz(3)`, and a name ending in `At` that says which moment it is (`postedAt`, later for example `updatedAt`) |
| **Foreign keys** | `job_postings.userId`, `applications.userId`, `applications.jobPostingId`, with constraints `job_postings_userId_fkey`, `applications_userId_fkey` and `applications_jobPostingId_fkey` | `<entity>Id` in camelCase, for example `userId` and `jobPostingId`, with Prisma's default constraint name `<table>_<column>_fkey` (for example `job_postings_userId_fkey`). So the snake_case names `user_id`, `job_posting_id` and `created_at` are written `userId`, `jobPostingId` and `createdAt`. |
| **Words that are also SQL type names** | None (`message` and `postedAt` were chosen instead of `text` and `date`) | Avoid PostgreSQL type names such as `text`, `date` or `time` as column names |

---

## 🐳 5. How the database runs

All values come from `docker-compose.yml`.

| Item | Value |
| --- | --- |
| **Compose service name** | `db` (the container is called `alumni-db-1`) |
| **Image and version** | `postgres:17.11-alpine`: PostgreSQL 17.11 on Alpine Linux. The tag fixes the exact version, so every `docker compose pull` gets the same PostgreSQL release. |
| **Port** | `127.0.0.1:5432:5432`: PostgreSQL's port 5432, published **only on this computer** (`127.0.0.1`), so other machines on the network can't connect |
| **Named volume** | `postgres_data` (Docker names it `alumni_postgres_data`), mounted at `/var/lib/postgresql/data`, where PostgreSQL keeps its files. It is declared under the top-level `volumes:` key. |
| **Healthcheck** | `pg_isready -U $POSTGRES_USER -d $POSTGRES_DB` every 5 s, timeout 5 s, 10 retries, with a 10 s start period. `docker compose ps` shows `healthy` when it passes. |
| **Restart policy** | `restart: unless-stopped` |
| **Startup order** | The `web` service has `depends_on: db: condition: service_healthy`, so the app starts only after the database is healthy |

**Stopping:**

| Command | Containers | Data in `postgres_data` |
| --- | --- | --- |
| `docker compose down` | Stopped and removed | **Kept**: the tables and rows are still there after the next `docker compose up` |
| `docker compose down -v` | Stopped and removed | **Deleted**, together with the volume: the next `up` starts with an empty database, and the migrations must be applied again |

The README's Persistence test showed both cases.

---

## 🔐 6. Connection settings

| File | In Git? | What it holds |
| --- | --- | --- |
| `.env` | **No.** Git-ignored (`.gitignore` rule `.env*`) and **never committed** | Your real, local values. Docker Compose and Prisma read it. |
| `.env.example` | **Yes.** It is the committed template (allowed by `!.env.example`) | The same variable names, with development-only values and a comment for each. It contains **no real secrets**. Create your own file with `cp .env.example .env`. |

`.dockerignore` also excludes `.env` files, so they are never copied into the app image.

| Variable | What it is for |
| --- | --- |
| `POSTGRES_USER` | The PostgreSQL user that the `db` container creates on its first start |
| `POSTGRES_PASSWORD` | That user's password. The template has a development-only value; use your own secret password in `.env`. |
| `POSTGRES_DB` | The database that the `db` container creates on its first start |
| `DATABASE_URL` | The connection string used **on your computer** by the app (`npm run dev`), the migrations and the seed: `postgresql://USER:PASSWORD@localhost:5432/DB`. Keep it in sync with the three values above. |

- **Inside Docker,** `docker-compose.yml` builds the `web` container's own `DATABASE_URL` from the three `POSTGRES_*` values, with host `db` instead of `localhost`. The app reads it in `lib/prisma.ts`.
- **No defaults for the user and password.** `docker-compose.yml` reads `POSTGRES_USER` and `POSTGRES_PASSWORD` with `${VAR:?message}`, so no password is written in the committed file, and Compose stops with a clear message (for example `Set POSTGRES_PASSWORD in .env (copy .env.example to .env)`) if one is missing. This also applies to the `web` service's `DATABASE_URL`. Only `POSTGRES_DB` has a default (`alumni`), because it is not a secret. Prisma reads `DATABASE_URL` from `.env` or from the shell.
- **Users and databases are created only once.** PostgreSQL creates them when the volume is new. After changing `POSTGRES_*` in `.env`, the database only uses the new values after `docker compose down -v`, which deletes the data.

---

## 🧱 7. Migrations and seed

### Migrations (Prisma Migrate)

A migration is a versioned SQL file that changes the database structure. Every copy of the database can be brought to the same structure by applying the files in order.

| Item | Value |
| --- | --- |
| Tool | Prisma Migrate (`prisma` 7.10.0, a dev dependency) |
| Prisma Client | `@prisma/client` 7.10.0 and the PostgreSQL adapter `@prisma/adapter-pg` 7.10.0 are installed. `npx prisma generate` writes the client to `generated/prisma/`, which is git-ignored. The app uses it through `lib/prisma.ts` (one shared client for the models), and the seed creates its own. |
| Settings | `prisma.config.ts`: schema path, migrations path, and `DATABASE_URL` loaded from `.env` |
| Table definitions | `prisma/schema.prisma` |
| SQL files | `prisma/migrations/<timestamp>_<name>/migration.sql`, plus `prisma/migrations/migration_lock.toml` (provider `postgresql`) |

Migrations so far:

| Migration | Status | What it does |
| --- | --- | --- |
| `20261021215739_init` | **Applied** | Creates `users` (`id`, `fullName`, `email`, `age`, `school`, `isAlumni` with default `false`, `graduationYear`) and `announcements` (`id`, `title`, `message`, `postedAt` with default `now()`), the two primary keys, and the unique index `users_email_key` |
| `20261021223924_add_job_postings_applications` | **Applied** | Creates `job_postings` and `applications` with their three foreign keys (`ON DELETE CASCADE`, and Prisma's default `ON UPDATE CASCADE`), the defaults (`status` `'applied'`, `createdAt` `now()`) and the unique pair (`userId`, `jobPostingId`). It was added as a new migration; `20261021215739_init` was not changed. |
| `20261125065612_add_user_roles_and_passwords` (Week 10) | **Applied** | Creates the enum `"Role"` (`ADMIN`, `ALUMNI`, `STUDENT`), adds `users.role` (default `'STUDENT'`) and `users.passwordHash`, and makes `users.age` optional. Existing rows are filled in before `passwordHash` becomes `NOT NULL`: user 1 gets `ADMIN`, the others `ALUMNI` if `isAlumni`, else `STUDENT`, and all get the bcrypt hash of the **demo-only** password `homecoming-demo` (the same hash as the seed). The older migrations were not changed. |
| `20261125071955_add_sessions` (Week 10) | **Applied** | Creates `sessions` (`id`, `tokenHash` with the unique index `sessions_tokenHash_key`, `userId`, `expiresAt`, `createdAt` with default `now()`) and the foreign key `sessions_userId_fkey` to `users.id` with `ON DELETE CASCADE`. Made by `npx prisma migrate dev --name add_sessions`; the older migrations were not changed. |
| `20261202154135_add_password_resets` (Week 11) | **Applied** | Creates `password_resets` (`id`, `userId`, `tokenHash` with the unique index `password_resets_tokenHash_key`, `expiresAt`, `usedAt`, `createdAt` with default `now()`) and the foreign key `password_resets_userId_fkey` to `users.id` with `ON DELETE CASCADE`. Made by `npx prisma migrate dev --name add_password_resets`; the older migrations were not changed. |
| `20261202180701_add_google_login` (Week 11) | **Applied** | Adds `users.googleId` (optional) with the unique index `users_googleId_key`, and makes `users.passwordHash` optional (an account made with Google has no password). Existing rows keep their hashes. Written from `npx prisma migrate diff` (the terminal was non-interactive for `migrate dev`) and applied with `npx prisma migrate deploy`; the older migrations were not changed. |
| `20261208120000_add_career_info` (Week 11) | **Applied** | Adds six optional `text` columns to `users`: `currentCompany`, `jobTitle`, `city`, `sector`, `linkedinUrl`, `bio`. Existing rows get `NULL`. Written from `npx prisma migrate diff` and applied with `npx prisma migrate deploy`; the older migrations were not changed. |
| `20261208140000_add_sector_other` (Week 11) | **Applied** | Adds the optional `text` column `users.sectorOther`. Existing rows get `NULL`; their `sector` values are kept as they are, even the ones no longer on the list. Written from `npx prisma migrate diff` and applied with `npx prisma migrate deploy`. |
| `20261208160000_full_name_turkish_collation` (Week 11) | **Applied** | Gives `users.fullName` the ICU collation `tr-x-icu`, so the directory sorts names with Turkish rules (C, Ç, D … S, Ş, T); the Alpine image's default collation sorts by bytes. Data unchanged. Written by hand (Prisma's schema can't express a collation, and `migrate diff` shows no drift afterwards) and applied with `npx prisma migrate deploy`. |

This `init` migration was rebuilt on 2026-10-22 with `npx prisma migrate reset` and `npx prisma migrate dev --name init`, while both tables were empty. It replaced an earlier, never-committed `init` migration (`20261014080338_init`) that still had `content`, `author` and `createdAt`, and no `isAlumni` or `graduationYear`.

Commands:

```bash
docker compose up -d db                     # start only the database, wait until healthy
npx prisma migrate dev --name <change>      # after editing schema.prisma: create a new migration and apply it
npx prisma migrate dev                      # apply existing migrations to a new or empty database
npx prisma migrate status                   # check that the database is up to date
npx prisma migrate deploy                   # apply migrations without creating new ones (staging/production)
npx prisma generate                         # write the Prisma Client to generated/prisma/ (git-ignored)
```

### Seed for development

The seed fills the tables with **fake data only, never real people**. Every email ends in `@example.com` or, for the three demo accounts, `@homecoming.test`; both domains are reserved and can't belong to anyone.

| Part | Value |
| --- | --- |
| Files | `prisma/seed.mts` (the script) and one factory per table in `prisma/factories/`: `userFactory.mts`, `announcementFactory.mts`, `jobPostingFactory.mts`, `applicationFactory.mts` |
| How it runs | `npx prisma db seed`, which runs `migrations.seed` from `prisma.config.ts`: `node prisma/seed.mts`. Node 24 runs the `.mts` file directly, so no TypeScript runner is installed. |
| Database access | Prisma Client (`generated/prisma/client.mts`) with the PostgreSQL adapter `@prisma/adapter-pg`, using `DATABASE_URL` from `.env`. Run `npx prisma generate` first on a fresh clone. |
| What it does | In one transaction: `TRUNCATE TABLE "password_resets", "sessions", "applications", "job_postings", "users", "announcements" RESTART IDENTITY` (reset tokens, sessions and applications first, then job postings, then the other tables; PostgreSQL only empties a referenced table in the same statement as the tables that point to it), then inserts **20 users** and the **3 demo accounts** (see Demo accounts) (`ALUMNI` or `STUDENT` by `isAlumni`, never `ADMIN`; all have the **demo-only** password `homecoming-demo`), **5 announcements**, **25 job postings** (2 or 3 for each of the first 10 users; the other 10 get none) and **30 applications**. Running it twice gives exactly the same rows, with ids starting at 1. |
| Same data every run | Faker (`@faker-js/faker`, a dev dependency) with a fixed seed (`2026`) and a fixed reference date (`2026-10-01T09:00:00Z`) |
| Safety | Refuses to run when `NODE_ENV` is `production`, because it deletes all users, announcements, job postings and applications. Only exception (Week 12, see Deployment): `--only-if-empty`, used by the container's start script for `SEED_DEMO=true`, which locks `users`, stops if it has any row, and only inserts (never empties a table). In production it uses random passwords and `DEMO_PASSWORD`, never `homecoming-demo`, and makes no demo admin (Deployment) |
| When | After the migrations, for example after `npx prisma migrate deploy` on a fresh database |

What the factories make:

| Table | Fields |
| --- | --- |
| `users` | `fullName` (Turkish first and last name), a unique `email` (`first.last@example.com`, with a number added if taken), `age` (from the graduation year for graduates, 18–25 for students), `school` (one of 5 universities, or empty for about 15%), `isAlumni` (about 60% `true`), and `graduationYear` **only when `isAlumni` is `true`** (otherwise empty; Week 11: spread over 2015–2026); `role` `ALUMNI` if `isAlumni`, else `STUDENT` (never `ADMIN`: the first admin is made with `npm run make-admin`); `passwordHash` the bcrypt hash of the **demo-only** password `homecoming-demo`, made with a fixed salt so every run stores the same hash. Never use this password for a real account. **Career info (Week 11), graduates only:** about 20% are **not employed yet** (no company, job title or sector); the others get `currentCompany` (a made-up company, about a third from 5 shared employers such as `Anadolu Bank`, so the top companies chart has real tops), `jobTitle` (one of 12 MIS job titles), `sector` (weighted over the 13 named sectors, most in IT, banking and consulting; about 1 in 16 `Other` with a `sectorOther` such as `Aviation`) and `bio` (one of 6 short templates, for about 60%). Every graduate gets a `city` (weighted over 10: mostly Istanbul, then Ankara and İzmir, a few abroad) and a `linkedinUrl` for about 70%; students have none. |
| Demo accounts (Week 11) | Three fixed accounts after the 40 fake users, with the same demo-only password: `admin@homecoming.test` (`ADMIN`), `alumni@homecoming.test` (`ALUMNI`, graduated 2020, with career info) and `student@homecoming.test` (`STUDENT`). `.test` is a domain reserved for testing, so these can't be real addresses. |
| `announcements` | `title` and `message` from 6 realistic templates (meetup, career talk, mentors wanted, class reunion, internships, profile update), 5 of them picked per run; `postedAt` is a past date in the year before the reference date |
| `job_postings` | `userId` (one of the first 10 users), `title` (from 10 MIS-related job titles), `company` (a made-up company name), `city` (one of 6 Turkish cities, or empty for about 15%), `description` (a short realistic text, or empty for about 25%), `createdAt` in the 90 days before the reference date |
| `applications` | 30 different (`userId`, `jobPostingId`) pairs picked at random; nobody applies to their own posting; `status` is the default `applied`; `createdAt` between the posting date and the reference date |

The seed is for development only. The app shows these rows on `/users`, `/users/:id` (with the user's job postings) and `/announcements`, and in the API.

---

## 👥 Roles

Every user has exactly one `role` (Week 10). It is stored in `users.role` and is `STUDENT` when not given. What each role may do is enforced by the Access rules below.

| Role | Who they are | What they may do |
| --- | --- | --- |
| `ADMIN` | Department staff who run the site | Manage users, announcements and job postings (create, edit, delete) and every application (`/admin/applications`). **Never applies to postings** (Week 11) |
| `ALUMNI` | Graduates of the department | Edit their own profile, view the directory, apply to postings |
| `STUDENT` | Current students | View the directory, apply to postings |

**Enforced through the Access rules below (Week 10).**

**Role and `isAlumni` are different things:** `role` is what you may do on the site, `isAlumni` is whether you graduated.

**`ADMIN` can't be chosen on the register page.** The register page offers only `ALUMNI` and `STUDENT`. Since Week 10 the seed creates no admin (its users are `ALUMNI` or `STUDENT` by `isAlumni`); the first admin is made from a terminal with `npm run make-admin -- <email>`, and after that an admin can make others on `/admin/users`.

**Safety rules (Week 10).** Checked in the model (`models/User.ts`), so they hold on every path: the admin panel, the Delete button on `/users`, and `DELETE /api/users/:id` / `PATCH /api/users/:id/role`.

| Rule | Message | API status |
| --- | --- | --- |
| An admin can't delete their own account | `You can't delete your own admin account.` | `409` |
| The last `ADMIN` can't be deleted | `The last admin can't be deleted.` | `409` |
| The last `ADMIN` can't be demoted (role changed to `ALUMNI` or `STUDENT`) | `The last admin can't be demoted. Make another user an admin first.` | `409` |

The count of admins and the change happen in one transaction, so two requests at once can't both pass. `npm run make-admin` only promotes, so it can never break these rules.

### Access rules (Week 10)

Every page, form and API endpoint has exactly one rule. The rules follow the Roles table:

| Rule | Who may | Otherwise: page | Otherwise: API |
| --- | --- | --- | --- |
| **public** | Everyone, logged in or not | — | — |
| **logged in** | Any logged-in user (any role) | `303` to `/login?next=<path>` | `401` `{ "error": "Not logged in." }` |
| **student or alumni** (Week 11, `member`) | A logged-in `STUDENT` or `ALUMNI`; **not an `ADMIN`** (admins don't apply for jobs). The only rule an admin doesn't pass | Not logged in: as above. Admin: the 403 page | Not logged in: `401`. Admin: `403` `{ "error": "Forbidden", "reason": "Only students and alumni can do this." }` |
| **owner or admin** | The user the record belongs to, or an `ADMIN` | Not logged in: as above. Logged in: the 403 page | Not logged in: `401`. Logged in: `403` `{ "error": "Forbidden", "reason": "..." }` |
| **admin only** | An `ADMIN` | Not logged in: as above. Logged in: the 403 page | Not logged in: `401`. Logged in: `403` `{ "error": "Forbidden", "reason": "..." }` |

**Pages and forms:**

| Page or form | Rule | Owner |
| --- | --- | --- |
| `/` (home), `/about` | public | |
| `/login`, `/register` and their forms; Log out (the header's account menu and `/me`) | public | |
| `/forgot-password` and `/reset-password` and their forms (Week 11; see Password reset) | public | |
| `/login/google`, `/login/google/callback` and `/login/google/complete` with its form and Cancel button (Week 11; see Login with Google) | public | |
| The 404 and 500 pages | public | |
| `/users` (the directory; Week 11: search, filters, sort, pages, see Alumni directory) | logged in; emails only for an admin or the user themselves (Email privacy) | |
| The "Add a user" form on `/users` | admin only | |
| `/users/:id` (a profile) | logged in | |
| `/users/:id/edit` and its form | owner or admin | the user `:id` |
| `/me` (My profile) and its forms: edit your own full name, school and graduation year; change your password (Week 10) | logged in; **always the session user**: no id comes from the URL or the body, so it can't open anyone else's data. Email and role are not editable here | the session user |
| `/jobs` (Jobs) | logged in; admins see the list with no Apply column and no "My applications" link (Week 11) | |
| The Apply button on `/jobs` (Week 10) | **student or alumni** (Week 11; before: logged in); **applying always uses the session user**: the button sends only the posting, and the application is made with status `applied`; a second application to the same posting is refused | |
| `/me/applications` (My applications) and its Withdraw button (Week 10) | **student or alumni** (Week 11; before: logged in); **always the session user**: only your own applications are listed, and Withdraw deletes an application only if it is yours | the session user |
| The Delete button of a user (on `/users` and `/users/:id`) | owner or admin | the user `:id` |
| `/announcements`, `/announcements/:id` | public | |
| The "Post an announcement" form, `/announcements/:id/edit` and its form, the Delete button of an announcement | admin only | |
| `/admin` (the dashboard: users by role, the counts, links to the sections) | admin only | |
| `/admin/users` and its forms: change a role, delete a user (editing uses `/users/:id/edit`) | admin only | |
| `/admin/announcements` and its forms: post, delete (editing uses `/announcements/:id/edit`) | admin only | |
| `/admin/jobs`, `/admin/jobs/:id/edit` and their forms: create a posting for a chosen owner, edit, delete | admin only | |
| `/admin/applications` and its forms: change the status (`applied`, `reviewed`, `hired` or `rejected`; anything else is refused), delete | admin only | |
| `/admin/mail` and its form: send a test mail (Week 11, see Mail) | admin only | |
| `/admin/stats`: statistics with bars (Week 11, see Statistics) | admin only | |
| The "Download CSV" button on `/users` (Week 11, see CSV export) | admin only (hidden for everyone else; the endpoint checks) | |

**API:**

| Endpoint | Rule | Owner |
| --- | --- | --- |
| `POST /api/login`, `POST /api/register` | public | |
| `POST /api/logout` | public (without a session it changes nothing: `204`) | |
| `POST /api/forgot-password`, `POST /api/reset-password` (Week 11; see Password reset) | public | |
| `GET /api/me` | logged in | |
| `GET /api/users` (Week 11: search, filters, sort and pages, see Alumni directory), `GET /api/users/:id` | logged in; the `email` only for an admin or the user themselves (Email privacy) | |
| `GET /api/users/export.csv` (Week 11, see CSV export) | admin only | |
| `POST /api/users` | admin only | |
| `PUT`, `PATCH`, `DELETE /api/users/:id` | owner or admin (`DELETE` also follows the safety rules) | the user `:id` |
| `PATCH /api/users/:id/role` (Week 10, used by the admin panel) | admin only; follows the safety rules | |
| `GET /api/users/:id/jobs` | logged in | |
| `POST /api/users/:id/jobs` | admin only | |
| `GET /api/users/:id/applications` | owner or admin | the user `:id` |
| `POST /api/jobs/:id/applications` (apply) | **student or alumni** (Week 11; an admin gets `403`); **the applicant is always the session user and the status is always `applied`**: the body isn't read, so a `userId` or `status` in it is ignored | |
| `PATCH /api/jobs/:id`, `DELETE /api/jobs/:id` (the admin panel) | admin only | |
| `DELETE /api/applications/:id` (the admin panel) | admin only | |
| `PATCH /api/applications/:id` (change the status) | owner or admin; only `status` changes. **Never the applicant** (unless they own the posting) | the user who owns the application's posting |
| `GET /api/jobs/:id/applications` (the applicants) | owner or admin | the user who owns the posting (`job_postings.userId`) |
| `POST /api/mail/test` (Week 11, send a test mail; see Mail) | admin only | |
| `GET /api/announcements`, `GET /api/announcements/:id` | public | |
| `POST /api/announcements`, `PUT`, `PATCH`, `DELETE /api/announcements/:id` | admin only | |
| `GET /api/swagger`, `GET /api/swagger/openapi.json` | public | |
| `GET /api/health` (Week 12: with a database check, see Deployment), `/hello`, `/hello/:name`, `/sum/:a/:b` | public (deliberate exceptions: they show no data); never rate limited | |
| Any unknown path under `/api` | public (it answers the JSON `404`) | |

**Where it is enforced:** one rules map, `ACCESS_RULES` in `lib/access.ts`, which follows these tables (one key per row, for example `"PATCH /api/users/[id]": "ownerOrAdmin"`), and one decision function, `decide()`. `lib/guard.ts` applies it at every entry point:

| Entry point | Guard | Not logged in | No access |
| --- | --- | --- | --- |
| API route handlers | `withAuth(key, handler, owner?)`, inside `withLogger`, so every `401` and `403` is logged | `401` `{ "error": "Not logged in." }` (a cookie that no longer works is cleared) | `403` `{ "error": "Forbidden", "reason": "Only an admin can do this." }` or `"Only the owner of this record or an admin can do this."` or `"Only students and alumni can do this."` |
| Pages | `guardPage(key, path, ownerId?)` at the top of the page | redirect to `/login?next=<path>` | `forbidden()`: the 403 page `app/forbidden.tsx` (status `403`) |
| Forms and buttons (server actions) | `guardForm(key, path, ownerId?)` at the top of each action: an action can be called with a POST to any page, so it checks itself | `303` to `/login?next=<path>` | `forbidden()`, nothing is changed |
| Before a page renders | `proxy.ts`: only whether a session cookie is there (no database) | `303` to `/login?next=<path>` | — (left to `guardPage`) |

The owner of a record: for `/users/:id` and `/api/users/:id/...` it is the user `:id`; for `/api/jobs/:id/applications` it is the user who owns the posting (looked up with `JobPostingModel.getById`); for `/api/applications/:id` it is the user who owns that application's posting (application, then posting). An admin passes without a lookup. Swagger reads the same map: every guarded operation lists its rule and its `401`/`403` answers.

Hiding a button the user may not use is only for looks; the guard is the real check. The views ask `can(key, viewer, ownerId)` from the same map: "Add a user" and "Post an announcement" (and their forms) show only for an admin; Edit and Delete of a user only on that user's own row or for an admin; Edit and Delete of an announcement only for an admin.

**Two details of Next.js:** a page whose cookie is there but no longer valid is redirected by `guardPage` with `307` (only `proxy.ts`, which runs before the page, can answer `303`). And a form sent **without JavaScript** that the guard refuses gets Next's 404 page instead of the 403 page (Next renders every `forbidden()` from a no-JavaScript form as "not found"); with JavaScript, the normal case, it is the 403 page. In both cases nothing is changed.

**My pages (Week 10):** `/me` and `/me/applications` take the user only from the session (`guardPage` and `guardForm` return it), never from the URL or the form. The edit form changes only `fullName`, `school` (empty clears it) and `graduationYear` (graduates only, 1950 to the current year), in `UserModel.updateOwnProfile`. Change password (`UserModel.changePassword`) needs the current password, a new one of at least 8 characters and the same again; only the new bcrypt hash is stored, and then every **other** session of the user is deleted (`SessionModel.removeOthers`), so this browser stays logged in. Withdraw (`ApplicationModel.removeOwn`) deletes with `id` **and** `userId` = the session user, so someone else's application is never deleted. Errors are shown under their field; passwords are never sent back, shown or logged.

**Links back after login:** `/login?next=<path>` returns to `<path>` after a successful login, but only if it is a relative path on this site (it starts with one `/`); anything else, such as `//evil.example` or `https://…`, goes to the home page.

### Navigation (Week 10; simplified in Week 11)

The header's menu depends on who is looking. Every item is shown only if the Access rules above let that user open its page; hiding an item is only looks, and the guard stays the real check. Since Week 11 the header has two parts: the **main bar** (pages) and, when logged in, an **account menu** (the user's name as a dropdown button).

| Item | Where | Links to | Logged out | `STUDENT`, `ALUMNI` | `ADMIN` |
| --- | --- | --- | --- | --- | --- |
| Home | main bar | `/` | Yes | Yes | Yes |
| About | main bar | `/about` | Yes | Yes | Yes |
| Announcements | main bar | `/announcements` | Yes | Yes | Yes |
| Users | main bar | `/users` | No | Yes | Yes |
| Jobs | main bar | `/jobs` | No | Yes | Yes |
| Admin | main bar | `/admin` | No | No | Yes |
| Log in | main bar | `/login` | Yes | No (hidden when logged in) | No |
| Register | main bar | `/register` | Yes | No (hidden when logged in) | No |
| My profile | account menu | `/me` | No | Yes | Yes |
| My applications | account menu | `/me/applications` | No | Yes | No (Week 11: admins don't apply) |
| Log out | account menu | — (a POST form) | No | Yes | Yes |

- **The account menu:** a `<details>` whose `<summary>` is the user's name with a small chevron (no role badge in the header; the role is shown on `/me`). It opens with one click, or Enter/Space from the keyboard (Tab reaches it), and also works without JavaScript (`<details>` is native). With JavaScript it closes on **Escape** (focus goes back to the name), on a **click outside**, when **focus leaves** it, when an **item is chosen**, and when the page changes.
- **Desktop:** the menu drops down under the name (a white panel, a 1px `--color-line` border, `--radius`, no shadow). **Phone (under 768px):** the name is on its own row at the end of the header and the menu opens **inside the header** (it pushes the page down, it never covers it).
- **The admin's menu** is My profile and Log out only (Week 11): admins don't apply, so My applications is hidden; `/me` shows no My applications link for them either.
- **Log out** is in the menu and, since Week 11, also a visible button on `/me`, next to the role badge (Student, Alumni or Admin) by the user's name.
- The link of the current page is marked with `aria-current="page"` (the accent colour, weight 600 and a 2px accent underline), in the main bar and in the account menu.

**Where it is built:** one list, `NAV_ITEMS` in `lib/navigation.ts` (label, link, the page's access key and its place: `main` or `account`), with `navFor(viewer)` (the main bar) and `accountLinksFor(viewer)` (the account menu), which keep an item only if `can()` from `lib/access.ts` allows its page (so the admin's menu is My profile and Log out). `components/SiteHeader.tsx` shows the main bar (`components/NavLinks.tsx` marks the current link) and `components/AccountMenu.tsx` the account menu. The access rules didn't change.

---

## 🔑 Login and sessions (Week 10)

Login checks a user's email and password and starts a session; the session is a row in `sessions` (migration `20261125071955_add_sessions`) and a cookie in the browser. Seeded users log in with their email and the **demo-only** password `homecoming-demo`.

**Login rules:**

1. **Email** and **password** are required. A missing one gives `400` with the field (`"email" is required.`, `"password" is required.`). The email is trimmed and lowercased, like on register.
2. **One generic error for everything else:** an unknown email and a wrong password both give `401` with exactly `Email or password is wrong.`, so the answer never tells whether an account exists.
3. The password is compared with `bcryptjs` against `users.passwordHash`. For an unknown email the app still runs a bcrypt compare against a dummy hash, so the time the answer takes doesn't tell either.

**Sessions:**

| Item | Rule |
| --- | --- |
| Token | 32 random bytes from `node:crypto`, written as base64url. It is sent to the browser in the cookie only. |
| What is stored | Only the token's SHA-256 hash (`sessions.tokenHash`), never the token |
| Lifetime | **7 days** from login (`sessions.expiresAt`); the cookie has the same lifetime |
| Expired session | Rejected (the user is logged out) and its row deleted |
| Logout | Deletes the session's row and clears the cookie |
| Deleting a user | Deletes their sessions (`ON DELETE CASCADE`) |

**Cookie settings:** name `homecoming_session`, `httpOnly` (JavaScript can't read it), `sameSite: lax` (always), `secure` **only when `APP_URL` starts with `https://`** (Week 12, see Deployment; before: in production), `path: /`, max age 7 days. The Google cookies follow the same `secure` rule.

**Where it lives:** `lib/session.ts` (`createSession`, `getCurrentUser`, `destroySession`) handles the cookie and calls `models/Session.ts` for the rows; checking the password is `UserModel.authenticate` in `models/User.ts`. The `/login` page, the Log out button and the API (`POST /api/login`, `POST /api/logout`, `GET /api/me`) all use them, through `controllers/AuthController.ts` and `controllers/ApiAuthController.ts`.

**What the answers look like:**

| Where | Success | Failure |
| --- | --- | --- |
| `POST /api/login` | `200` with the user (`id`, `fullName`, `email`, `age` if any, `school` if any, `isAlumni`, `graduationYear` if any, `role`) and the cookie | `400` `{ "error": "\"email\" is required.", "field": "email" }`; `401` `{ "error": "Email or password is wrong." }` |
| `POST /api/logout` | `204`, the row deleted, the cookie cleared (also when not logged in) | — |
| `GET /api/me` | `200` with the same user | `401` `{ "error": "Not logged in." }`; a cookie that no longer works is cleared |
| `/login` page | `303` to the home page; the header shows the user's name, a menu with "Log out" (Week 11) | The same form with the email kept, never the password, and the error in `--color-danger` |

Not built: no email verification. Failed logins are rate limited since Week 11 (see Rate limiting). Password reset exists since Week 11 (see Password reset).

---

## 🚦 Rate limiting (Week 11)

Simple **in-memory** limits against password guessing and mail flooding, in one place: `lib/rateLimit.ts`, called by the controllers. A request over the limit gets the one generic message **"Too many attempts, try again later."**: the API answers **`429`** with `{ "error": "Too many attempts, try again later." }` and a `Retry-After` header (seconds); a page shows the message on its form (Google: `/login?google=rateLimited`).

| What | Key | What counts | Limit | Then |
| --- | --- | --- | --- | --- |
| Login: `POST /api/login` and the `/login` form | IP + email | **failed** attempts only; a successful login doesn't count and clears the count | 5 in 15 minutes | blocked 15 minutes, **even with the right password** |
| Forgot password: `POST /api/forgot-password` and the `/forgot-password` form | IP + email | every request (each may send a mail) | 5 in 15 minutes | blocked 15 minutes |
| Register: `POST /api/register` and the `/register` form | IP + email | every attempt (a typo fixed and sent again counts too) | 10 in 15 minutes | blocked 15 minutes |
| Login with Google start: `GET /login/google` | IP (no email is known yet) | every start | 10 in 15 minutes | blocked 15 minutes |

- **The login error stays generic:** a wrong email and a wrong password still give the same `401` "Email or password is wrong."; the block message says nothing about whether the account exists. The email in the key is trimmed and lowercased.
- **IP (Week 12):** the **last** address of `X-Forwarded-For` (`lib/site.ts`), else `X-Real-IP`, else `unknown`. Proxies append to this header, so the last entry is the one our own proxy (Traefik) wrote; entries a client adds itself come first and are ignored. Without a proxy (`npm run dev`, `docker compose`), Next.js fills the header from the socket. Before Week 12 it was the first address, which a client could fake.
- **It resets when the server restarts** (and is per process: two servers would each count on their own). Production would keep the counts in a shared store (e.g. Redis) or the database.
- Old entries are dropped when they expire, so the memory use stays small.

## 📬 Mail (Week 11)

Mail is the first outside service. It stores nothing in the database: **no new table and no migration**.

**Layers:** Controller → Service → Provider.

| Layer | File | Job |
| --- | --- | --- |
| Controller | `controllers/AdminMailController.ts` (the `/admin/mail` form), `controllers/ApiMailController.ts` (`POST /api/mail/test`) | Reads the input, calls `MailService`, turns the result into a form message or JSON. Never imports a provider. |
| Service | `services/MailService.ts`, `services/mailTemplates.ts` | The app logic: checks the input and the settings, builds the mail (plain text and HTML), picks the sender, calls the provider, logs failures. |
| Provider | `providers/MailProvider.ts` (the interface), `providers/MailtrapProvider.ts` | The only code that talks to Mailtrap: `POST https://sandbox.api.mailtrap.io/api/send/<MAILTRAP_INBOX_ID>` with `Authorization: Bearer <MAILTRAP_API_TOKEN>` and a JSON body (`from`, `to`, `subject`, `text`, `html`). Another provider only needs a new file with the same `send()` |

**Settings** (in `.env`, never committed; `.env.example` has the names with placeholders). They are read when a mail is sent, not at start-up, so the app starts and runs without them.

| Variable | Read by | What it is |
| --- | --- | --- |
| `MAILTRAP_API_TOKEN` | `MailtrapProvider` | The Mailtrap API token. Secret: never shown, returned or logged |
| `MAILTRAP_INBOX_ID` | `MailtrapProvider` | The id of the Mailtrap sandbox (the number in `https://mailtrap.io/sandboxes/<id>`), digits only |
| `MAIL_FROM` | `MailService` | The sender's email address, for example `alumnest@example.com` |
| `APP_URL` | `MailService` | The site's address for the link in every mail, for example `http://localhost:3000`; must start with `http://` or `https://` |

**Test mail rules** (`MailService.sendTestMail`, for both the page and the API):

| Field | Rule | Message |
| --- | --- | --- |
| `to` | Required; trimmed; valid email format. The page fills in the admin's own email | `"to" is required.`, `"to" must be a valid email address.` |
| `subject` | Required; not empty after trimming; at most 150 characters | `"subject" is required.`, `"subject" must be at most 150 characters.` |
| `message` | Required; not empty after trimming; at most 5000 characters | `"message" is required.`, `"message" must be at most 5000 characters.` |

**Answers:**

| Case | Page (`/admin/mail`) | API (`POST /api/mail/test`) |
| --- | --- | --- |
| Sent | "Test mail sent to <to>. Open your Mailtrap sandbox to read it." | `200` `{ "sent": true, "to": "...", "messageIds": ["..."] }` |
| A field breaks a rule | The message under its field | `400` `{ "error": "...", "field": "..." }` |
| A setting is missing or invalid | A notice at the top of the page naming the missing settings, and "Mail isn't set up yet. Ask the developer to fill in the mail settings in .env." under the form | `503` `{ "error": "Mail isn't set up yet.", "missing": ["MAILTRAP_API_TOKEN", ...] }` (names only, never values) |
| Mailtrap refuses or can't be reached (10 s timeout) | "The mail could not be sent. Try again later." under the form | `502` `{ "error": "The mail could not be sent. Try again later." }` |

**Logging:** a failure is written to the terminal and to `logs/error.log` with the details (Mailtrap's status code and its error text, or the network error), never the token: the provider never puts the token in an error, and `lib/redact.ts` also replaces the token's value with `[redacted]` in every log. A missing setting is logged as one line with the missing names. The API request itself is logged by `withLogger` as usual.

**Mail look:** every mail has a plain-text part and a small HTML part. Email clients ignore stylesheets, so the HTML uses inline styles with the BRAND.md colours (Week 11 look): page `#F9F8F6`, a white card with a `#F0E9E1` border and a `#0254A5` top bar, text `#171417`, the wordmark, heading and link button in navy `#13426F` (a pill with white text), small print `#6B6B6B`, radius 12px, no shadows; the wordmark "Alumnest" in a serif font (Source Serif 4 at weight 400, falling back to Georgia). Every value typed by the admin is HTML-escaped.

**Mailtrap's sandbox only catches test mail:** every mail lands in the Mailtrap sandbox, never in a real inbox.

**Welcome mail (Week 11):** after a successful registration (page and API), `MailService.sendWelcomeMail` sends a short welcome mail to the new user. It is sent after the answer (Next.js `after()`), so it never slows down or breaks registration: if sending fails (or mail isn't set up), the account is still created and the failure is only logged.

---

## 🔁 Password reset (Week 11)

The table is `password_resets` (section 2). The logic is in `services/PasswordResetService.ts` (models `PasswordResetModel` and `UserModel`, and `MailService` for the mail).

**Rules:**

| Item | Rule |
| --- | --- |
| Token | 32 random bytes from `node:crypto`, written as base64url (43 characters). Sent only in the mail's link: `<APP_URL>/reset-password?token=<token>` |
| What is stored | Only the token's SHA-256 hash (`password_resets.tokenHash`), never the token |
| Lifetime | **1 hour** from the request (`expiresAt`) |
| Single use | Using a token sets `usedAt`, in one transaction that only succeeds while `usedAt` is empty and `expiresAt` is in the future; a second use is refused. The user's other unused tokens are marked used too |
| New password | At least 8 characters, and `confirmPassword` the same (as on register); only its bcrypt hash is stored |
| On success | The new hash is stored, the token is marked used, and **all** of the user's sessions are deleted (every device is logged out); the page then shows a link to `/login` |
| Deleting a user | Deletes their reset tokens (`ON DELETE CASCADE`) |

**Forgot password (`/forgot-password`, `POST /api/forgot-password`):** one field, `email` (required, valid format). The answer is **always the same**, whether or not the email has an account: "If this email has an account, we sent a link." (API: `200` `{ "message": "If this email has an account, we sent a link." }`). Only when the account exists is a token made and the mail sent, after the answer (Next.js `after()`), so the answer's timing doesn't tell either. A failed or unconfigured mail is only logged.

**Reset password (`/reset-password?token=...`, `POST /api/reset-password`):** `token`, `password`, `confirmPassword`.

| Case | Page | API |
| --- | --- | --- |
| Success | "Your password was changed. Every device was logged out." with a link to `/login` | `200` `{ "message": "Your password was changed. Log in with your new password." }` |
| Unknown or malformed token | "This reset link isn't valid. Ask for a new one." with a link to `/forgot-password` | `400` `{ "error": "This reset link isn't valid.", "field": "token" }` |
| Expired token | "This reset link has expired. Links work for 1 hour. Ask for a new one." | `400` `{ "error": "This reset link has expired.", "field": "token" }` |
| Used token | "This reset link was already used. Ask for a new one." | `400` `{ "error": "This reset link was already used.", "field": "token" }` |
| Password rules | The message under its field | `400` `{ "error": "\"password\" must be at least 8 characters.", "field": "password" }` or `"\"confirmPassword\" must match \"password\"."` |

**Never logged or returned:** the token, its hash and the passwords. The reset page's URL holds the token, so `next.config.ts` leaves `/reset-password` out of Next's development request log, and `lib/redact.ts` replaces any `token=...` in a log with `token=[redacted]`. `withLogger` logs only the path of an API request, never its body.

**Rate limited (Week 11):** 5 requests per IP and email in 15 minutes (see Rate limiting).

---

## 🟢 Login with Google (Week 11)

**Status: implemented** (migration `20261202180701_add_google_login`). OAuth 2.0 authorization-code flow, in three layers: the routes call `controllers/GoogleAuthController.ts`, which calls `services/GoogleAuthService.ts`, which calls `providers/GoogleAuthProvider.ts` (the only code that talks to Google, plain HTTPS with `fetch`; no new library). Settings: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `APP_URL` (the redirect address is `<APP_URL>/login/google/callback`).

**Flow:**

1. "Log in with Google" on `/login` or `/register` (an outlined button under an "or" line; "Login with Google isn't set up yet." instead when the settings are missing) opens `GET /login/google?next=...`: makes a random state (32 bytes), stores it and a safe `next` in `httpOnly` cookies (10 minutes, path `/login/google`) and redirects to Google's sign-in page (scopes `openid email profile`).
2. Google sends the browser back to `GET /login/google/callback?code=...&state=...`.
3. The callback checks that `state` equals the cookie (then deletes the cookie), exchanges `code` at Google's token endpoint for an ID token, and reads `sub`, `email`, `email_verified` and `name` from it.
4. A user with this `googleId`: logged in (the existing session helper, `lib/session.ts createSession`). Else a user with this email: the account is **linked** (`googleId` is set) and logged in. Else: a new person, sent to `/login/google/complete` to finish their profile (the Google name, email, `sub` and `next` wait in a signed (HMAC-SHA256), `httpOnly` cookie for 15 minutes, never in the URL); nothing is stored until they finish.
5. `/login/google/complete`: full name (Google's name to start), role (Alumni or Student), graduation year (Alumni only), school (optional); the email is shown read-only and always taken from the cookie. The register rules apply without email and passwords (`UserModel.registerWithGoogle`); errors are shown under their fields. Create account: a user with `googleId` set and no `passwordHash`, a session, the welcome mail, the cookie deleted. Cancel, or a missing, changed or expired cookie: back to `/login` with a message.
6. After login (steps 4 and 5): the `next` page if there was one (checked with `safeNext`), else home.

**Rules:**

| Item | Rule |
| --- | --- |
| Forged logins | The `state` must match the cookie set by `/login/google`; a wrong or missing state is refused and nobody is logged in |
| Email | Only an email Google marks as verified (`email_verified: true`) is accepted; otherwise refused |
| Same email | An existing account with the same email is linked to Google (its password, if any, keeps working) |
| Another Google account | An account already linked to a different Google id is refused (not re-linked) |
| New email | Goes to the "complete your profile" step (`/login/google/complete`); the account is made only there, with no password |
| Role | A new account gets `STUDENT` or `ALUMNI` like register (`ADMIN` is not offered and is refused); an admin can change roles afterwards on `/admin/users` |
| Rate limiting | The start, 10 per IP in 15 minutes (Week 11, see Rate limiting); the Google app is in testing mode for the course, so only its listed test users can log in |
| ID token | Taken straight from Google's token endpoint over HTTPS; its `iss`, `aud` (our client id) and `exp` are checked |
| Missing settings | `/login/google` doesn't crash: it sends the browser to `/login` with "Login with Google isn't set up yet." and the missing names are logged (names only) |
| Never logged or shown | The code, the tokens, the client secret and the state. `next.config.ts` leaves `/login/google` out of the development request log, `withLogger` logs only the path, and `lib/redact.ts` replaces `code=`, `state=` and token values, and the client secret |

**Errors (all go back to `/login` with a message; nobody is logged in):** missing settings; a wrong or missing state ("Google sign-in couldn't be checked. Try again."); Google cancelled or refused; an unverified email; an account linked to another Google id; Google can't be reached (details only in the server log).

---

## 🚢 Deployment (Week 12)

One Docker image, built from the `Dockerfile`, runs everywhere: locally (`docker compose up`), in **CI** (GitHub Actions), on **Render** (the main host, from the Blueprint `render.yaml`) and on **Coolify** (the alternative: Traefik in front, PostgreSQL in its own container). The hosts put a reverse proxy with HTTPS in front of it and run PostgreSQL separately.

| Item | Design |
| --- | --- |
| CI (`.github/workflows/ci.yml`) | On every push and pull request to `main`, timeout 10 minutes: build the image, start a PostgreSQL 17 service container, run the image with `DATABASE_URL`, `APP_URL` and test-only dummies (`SEED_DEMO=true`, `DEMO_PASSWORD=a-test-password-123`), and wait until `GET /api/health` returns `200`; otherwise print the container log and fail. No real secrets. |
| Render (`render.yaml`) | Web service `alumnest`: `runtime: docker`, plan `free`, region `frankfurt`, `healthCheckPath: /api/health`, `autoDeployTrigger: checksPass` (deploy a commit only when its GitHub checks pass). Database `alumnest-db`: free PostgreSQL 17 in Frankfurt. `DATABASE_URL` comes from the database (`fromDatabase`, `connectionString`), `SEED_DEMO` is `"true"`, and `APP_URL`, `ADMIN_EMAIL`, `DEMO_PASSWORD`, the Mailtrap and Google values are `sync: false` (entered in the dashboard, never in the file). Render sets `PORT`. |
| CD | Green CI → Render deploys by itself. Red CI → no deploy. A deploy whose start fails (a migration error, or `/api/health` never `200`) is not switched to: the old version keeps running. |
| Free plan limits | The web service sleeps after 15 minutes without traffic (the next visit waits about a minute); the free database expires after 30 days (then 14 days to upgrade before it is deleted), has no backups and 1 GB; the container's files (`logs/`) are lost on restart. |
| Image | `Dockerfile`, multi-stage on `node:24-alpine`: `npm ci` -> `prisma generate` + `next build` (standalone) -> a small runner with the standalone server, plus `/app/tools` (the Prisma CLI, the migrations, the seed, `scripts/start-tasks.mts`; owned by root, read-only for the app). Runs as the non-root `node` user; only `logs/` is writable. |
| Network | Listens on `0.0.0.0:$PORT` (`PORT` default `3000`), `EXPOSE 3000`. The host's proxy (Render's, or Traefik on Coolify) forwards to it over plain http; Render sets `PORT` itself. |
| Secrets | None in the image: `.dockerignore` leaves out every `.env*` file, `.git`, `node_modules`, `logs` and `docs` (screenshots). Every setting is read from the environment **at runtime** (no route is prerendered with them, and no `NEXT_PUBLIC_` variable holds one). |
| Start (`scripts/docker-start.sh`) | 1. `prisma migrate deploy` (pending migrations only, never a reset; a failure stops the container). 2. `SEED_DEMO=true`: the demo seed, **only when `users` is empty**: checked by the start script and again inside the seed's transaction (it locks `users`, counts, and stops if there is a row; in this mode it never truncates). 3. `ADMIN_EMAIL`: the user with that email becomes `ADMIN` **only if it has signed in with Google** (`googleId` set) or already is one; a password-only account is never promoted (the log says so). 4. `exec node server.js`. The log shows user ids and counts only, never an email, password or `DATABASE_URL`. |
| `ADMIN_EMAIL` and Google | A Google login whose **verified** email equals `ADMIN_EMAIL` gets `ADMIN` (existing, linked or new account; `GoogleAuthService`). Password registration never promotes, because nobody checked that email; neither does the start-up step for a password-only account. |
| Production seed passwords | With `NODE_ENV=production` the seed never uses the public `homecoming-demo` and never creates `admin@homecoming.test`. The 40 fake users get a random, unguessable password each (32 random bytes, never stored or shown). The demo accounts `alumni@` and `student@homecoming.test` are created only when `DEMO_PASSWORD` is set (at least 12 characters, bcrypt with a random salt); otherwise they are skipped. Development is unchanged. |
| Slow servers | Render's free CPU is very slow. The seed hashes every password **before** its transaction (production: one random password, hashed once, shared by all fake users), and the transaction has `maxWait` 30 s and `timeout` 120 s. A failed or hung (5 min) demo seed only logs an error and the app starts; a failed `migrate deploy` still stops the start. |
| Health | `GET /api/health`: public, no login, not rate limited, `Cache-Control: no-store`. `SELECT 1` within 3 s -> `200 {"status":"ok"}`; otherwise `503 {"status":"error","error":"The database is not reachable."}` (the reason is logged in one redacted line). Used by the image's `HEALTHCHECK` (every 30 s, `wget`) and Coolify. |
| Cookies | `httpOnly` and `sameSite: lax` always; `secure` only when `APP_URL` starts with `https://`. The site may first run over plain http on an IP address, where a secure cookie would never come back and login would fail. |
| Behind the proxy (`lib/site.ts`) | **Client IP** (rate limiter): the last `X-Forwarded-For` entry (the one Traefik wrote). **Links and redirects:** from `APP_URL`; without it, from the last `X-Forwarded-Proto` (`http`/`https` only) and `X-Forwarded-Host`/`Host` (checked against a host pattern), never from `request.url` (behind the proxy that is the app's own `http://0.0.0.0:3000`). Mails and Google's redirect address always use `APP_URL`. |

**Environment values on the server** (Render: `DATABASE_URL` and `SEED_DEMO` come from the Blueprint, `PORT` from Render): `DATABASE_URL` and `APP_URL` (required); `ADMIN_EMAIL` (recommended); `SEED_DEMO` and `DEMO_PASSWORD`, the three Mailtrap values and the two Google values (optional). `PORT`, `HOSTNAME` and `NODE_ENV` are set in the image.

---

## 🔤 Data Types Used

| Type | In the app (TypeScript / JSON) | In PostgreSQL | Used for |
| --- | --- | --- | --- |
| Text | `string` | `text` | `fullName`, `email`, `school`, `title`, `message`, `company`, `city`, `description`, `status`, `passwordHash` (a bcrypt hash; never sent to the client) |
| Enum (Week 10) | `string` union `"ADMIN" \| "ALUMNI" \| "STUDENT"` | Enum type `Role` | `role` |
| Whole number | `number` (only whole numbers are stored) | `integer` | `id`, `age`, `userId`, `jobPostingId`, `graduationYear` (shown on the `/users` pages, set by register) |
| Yes/no | `boolean` | `boolean` | `isAlumni` (shown as an "Alumni" badge on the `/users` pages; set by register from the role; not in `/api/users` or the `/users` forms) |
| Date and time | ISO 8601 `string` in UTC, made from the database value with `toISOString()`, for example `"2026-10-07T08:15:00.000Z"` | `timestamptz(3)` (to the millisecond) | `postedAt` (`createdAt` in the app's API), `createdAt` (job postings and applications), `sessions.expiresAt` and `sessions.createdAt` (never sent to the client), `password_resets.expiresAt`, `usedAt` and `createdAt` (Week 11, never sent) |
| Optional | Key left out of the JSON, never `null` | Nullable column (`NULL`) | `age` (since Week 10), `school`, `city`, `description`, `graduationYear` |

---

## 🔄 Type Conversion and Validation Rules

These are the **current** rules from `lib/parseBody.ts`, `models/User.ts`, `models/Announcement.ts` and `models/JobPosting.ts`. They use the code's field names (`content`, `createdAt`, `author`). There are no rules for `isAlumni` and `graduationYear` yet.

### On the way in

- **JSON bodies** keep their JSON types. `"age": "25"` stays a string and is rejected. The body must be an object; invalid JSON and arrays give `400`.
- **Form bodies** (`multipart/form-data`, urlencoded) arrive as text. `formDataToObject` handles them:
  - It turns `age`, `userId`, `jobPostingId` and `graduationYear` (register, Week 10) into numbers when they look like one (`"25"` → `25`). These are the only numeric fields it converts.
  - It skips empty fields, so an empty field counts as "not sent".
  - It skips uploaded files.
  - If a name appears twice, the last value is kept.
- **An `id` in the body is always ignored**, and so is an announcement's `createdAt`. Unknown keys are dropped.
- **Text fields are trimmed** by the model before they are checked and saved. **`email` is also lowercased**, so the case-sensitive unique index treats `Ayse@Example.com` and `ayse@example.com` as the same email.
- **Ids in the URL** must be digits only. Anything else matches no record (`404`).

### Validation (the model throws a `ValidationError` naming the field)

| Field | Rule | Message |
| --- | --- | --- |
| `fullName`, `email`, `age` (users, `/api/users` and the `/users` form); `title`, `content` (announcements); `title`, `company` (job postings) | Required on create (POST) and replace (PUT) | `"<field>" is required.` |
| `school` (users) | Required on PUT only (PUT needs every user field) | `"school" is required.` |
| All text fields | Must be a string and not empty after trimming; `null` is rejected | `"<field>" must be a non-empty string.` |
| `email` | Must match `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` | `"email" must be a valid email address.` |
| `email` | Unique among users. Checked by the **database** (unique index `users_email_key`), not by a query before saving: the model catches Prisma's unique-violation error `P2002` and throws a `ConflictError`. A user may keep their own email. | `"email" is already used by another user.` (**409**, `field: "email"`) |
| `age` | A number, whole, greater than 0; no maximum | `"age" must be a positive whole number.` |
| PATCH / edit form | At least one known field | `Send at least one of: …` |
| `title` (job postings, Week 7) | At most 120 characters after trimming | `"title" must be at most 120 characters.` |
| Any other field | No maximum length in the code | — |
| `fullName` (register) | Required; not empty after trimming | `"fullName" is required.` |
| `email` (register) | Required; trimmed and lowercased; valid format; unique (database index, `409`) | `"email" is required.`, `"email" must be a valid email address.`, `"email" is already used by another user.` |
| `password` (register) | Required; at least 8 characters. Only its bcrypt hash is stored (`passwordHash`) | `"password" must be at least 8 characters.` |
| `confirmPassword` (register) | Must be exactly the same as `password`; never stored | `"confirmPassword" must match "password".` |
| `role` (register) | Required; `ALUMNI` or `STUDENT` only (`ADMIN` is refused) | `"role" must be ALUMNI or STUDENT.` |
| `graduationYear` (register) | Required for `ALUMNI`: a 4-digit whole number from 1950 to the current year. Not allowed for `STUDENT` | `"graduationYear" is required for alumni.`, `"graduationYear" must be a year from 1950 to <current year>.`, `"graduationYear" is not allowed for students.` |
| `school` (register) | Optional; not empty if sent | `"school" must be a non-empty string.` |

### Career info (Week 11)

Seven optional fields on `users` say where a person is now. They are checked by the model (`models/User.ts`, `checkCareer`), the same way for every form and the API:

| Field | Rule | Error (API, `400`) |
| --- | --- | --- |
| `currentCompany`, `jobTitle` | Trimmed text, 1–100 characters | `"currentCompany" must be at most 100 characters.` |
| `city` | Trimmed text, 1–80 characters | `"city" must be at most 80 characters.` |
| `sector` | One of: `Information Technology`, `Banking & Finance`, `Consulting`, `E-commerce & Retail`, `Manufacturing`, `Telecommunications`, `Healthcare`, `Education & Research`, `Public Sector`, `Non-profit & International Orgs`, `Media & Marketing`, `Logistics & Supply Chain`, `Entrepreneurship`, `Other`. A value saved before the list changed (e.g. `Software & IT`) is still accepted **for that user only, unchanged**, so editing doesn't break | `"sector" must be one of: …` |
| `sectorOther` | Only when `sector` is `Other`: required, trimmed, 1–60 characters. When `sector` is anything else (or empty) it is **cleared**, whatever was sent | `"sectorOther" is required when "sector" is "Other".`, `"sectorOther" must be at most 60 characters.` |
| `linkedinUrl` | Trimmed, at most 200 characters, `https://`, host `linkedin.com` or `*.linkedin.com` | `"linkedinUrl" must be an https://linkedin.com address.` |
| `bio` | Trimmed, at most 500 characters; line breaks are kept | `"bio" must be at most 500 characters.` |

- **Which sector counts:** the one sent, or for `PATCH` without `sector` the saved one. So `PATCH {"sector": "Other"}` needs `sectorOther` too (unless one is saved), and `PATCH {"sectorOther": "Aviation"}` works only if the saved sector is `Other`.
- **The "Your sector" field** is always in the form and always sent, so it works with JavaScript off; the server decides. CSS shows it only while `Other` is chosen (`:has()`; a browser without it just always shows it), and the browser marks it required then. Switching from another sector to `Other` empties the box, so an old value is never sent by mistake; `Other` with an empty (or spaces-only) box is always refused, and only a `PATCH` that leaves `sectorOther` out keeps the saved one. A saved sector no longer on the list is shown as an extra choice, "<value> (old)", so the form keeps it.
- **After a save:** the action revalidates the whole layout (`/me`, `/users`, `/users/:id`, the header's name), and the `/me` and edit forms are rebuilt (keyed on the answer's time) from the saved values, never from what was typed.
- **Clearing:** `null` or an empty string (after trimming) clears a field. A wrong type (a number, an object) is refused: `"<field>" must be text.`
- **Where they are edited** (same access rules as before): `/me` (the session user; the whole form is sent, so an empty field clears it), `/users/:id/edit` (owner or admin; an empty career field clears it, while an empty name, email or age keeps the current value), `PATCH /api/users/:id` (only the fields sent) and `PUT /api/users/:id` (the whole user: a career field left out is cleared).
- **Where they are shown:** `/users/:id` (company, job title, city, sector (the typed `sectorOther` instead of `Other`; an old value as saved), a LinkedIn link and the bio, `—` when empty) and every user object of the API (a field is left out when it is empty, like `school`).
- **Who sees them:** every logged-in user, like the rest of the profile (`/users/:id` is "logged in"). The email is the only private field (see Email privacy).

### Alumni directory (Week 11)

`/users` is the alumni directory: search, filters, sort and pages, all **on the server** and all in the **URL query**, so a link shows the same list to anyone who may see `/users`. `GET /api/users` takes the same parameters. The query is built with Prisma only (`UserModel.searchDirectory`, no raw SQL); the parameters are read in one place (`lib/directory.ts`, `parseDirectoryQuery`).

| Parameter | Meaning | Rule | Example |
| --- | --- | --- | --- |
| `q` | Name or company | Trimmed, at most 100 characters; matches a part of `fullName` **or** `currentCompany`, case ignored | `q=ayşe`, `q=trendyol` |
| `role` | Role | `ADMIN`, `ALUMNI` or `STUDENT` | `role=ALUMNI` |
| `graduationYear` | Graduation year | A whole number; exact match | `graduationYear=2020` |
| `city` | City | Exact match, case ignored | `city=Istanbul` |
| `sector` | Sector | Exact match of the saved `sector` (`Other` matches every typed sector) | `sector=Consulting` |
| `sort` | Order | `name` (default: full name A–Z, Turkish letter order, see the migration `full_name_turkish_collation`) or `year` (graduation year, newest first; no year last; then name) | `sort=year` |
| `page` | Page | A whole number from 1; **10 users per page**. A page after the last shows the last page | `page=2` |

- **Filters together:** every filter given must match (AND). An empty parameter (`city=`) is the same as none.
- **Dropdown options come from the data:** the role list is the 3 roles; the graduation years, cities and sectors are the distinct values saved in `users` (years newest first, the rest A–Z), so there is never an option with no one behind it.
- **Wrong values:** the page ignores a wrong value (e.g. `graduationYear=abc`, `role=KING`, `page=-1`) as if it were not there. The API answers `400` with the first one, e.g. `"graduationYear" must be a whole number.`, `"role" must be one of: ADMIN, ALUMNI, STUDENT.`, `"sort" must be "name" or "year".`, `"page" must be a whole number from 1.`, `"q" must be at most 100 characters.`
- **The page shows:** the filter form (a GET form, so it works without JavaScript), the count for the current filters ("12 users found", "1 user found"), "Clear filters" (a link to `/users`) when any filter is set, the table (name, role badge, graduation year, company, job title, city, and email when allowed), the pages ("Page 2 of 3", Previous, Next, keeping the filters), and an empty state ("No one matches these filters." with Clear filters).
- **`GET /api/users` answer** (changed in Week 11, was a plain array): `{ "users": [...], "total": 23, "page": 1, "pageSize": 10, "pageCount": 3 }`. Each user has the profile fields, the career fields, `isAlumni`, `graduationYear` and `role`.
- **Access:** unchanged (`/users` and `GET /api/users` are "logged in").

### Email privacy (Week 11)

A user's **email** is shown only to an **admin** and to **the user themselves**: on `/users` (the email column shows "Hidden" otherwise), on `/users/:id` (the Email line is left out), in `GET /api/users` and in `GET /api/users/:id` (the `email` key is left out). Decided in one place, `canSeeEmail(viewer, userId)` in `lib/access.ts`; `hideEmail` (`models/User.ts`) leaves the email out, in `UserModel.searchDirectory` and in the controllers for one user (`UserDirectoryController.profile`, `ApiUserController.getById`). Not affected: `/me` and `GET /api/me` (always your own), the admin panel (admins only), and the answers of `PUT`/`PATCH` (only the owner or an admin can call them). Searching by `q` never matches an email.

### Statistics (Week 11)

`/admin/stats` (admin only, linked from the `/admin` sections) shows where the graduates are. **Alumni** here means users with `isAlumni = true`. Every number comes from Prisma (`count` and `groupBy`, no raw SQL) in `UserModel.stats()`.

| Part | What it counts |
| --- | --- |
| Totals (at the top) | All users, alumni, students, admins, and alumni with a current company |
| Employed share | Alumni with `currentCompany` set, as a number and a percent of all alumni (`0%` when there are none) |
| Alumni per graduation year | `groupBy graduationYear`, oldest first; alumni without a year are counted as "No year" |
| Alumni per sector | `groupBy sector`, most first; a typed sector counts under `Other` (the `sector` column is `Other`, the typed text is in `sectorOther`); no sector is "Not set" |
| Top 10 cities, top 10 companies | `groupBy city` / `currentCompany` for alumni, most first, then A–Z, at most 10 each; empty values are left out |

- **Bars:** plain CSS (no chart library). Each bar is a list item with the label, the number and the percent as **text**; the bar itself is decoration (`aria-hidden`), its width is the count divided by the largest count in that list. Brand colours only: a navy bar on a pale track.
- **Empty data:** a list with no rows shows "No data yet."

### CSV export (Week 11)

An admin can download the directory as CSV: the **"Download CSV"** button on `/users` and `GET /api/users/export.csv` (both admin only; the button links to the endpoint with the current filters).

- **Which users:** the same filters and sort as the directory (`q`, `role`, `graduationYear`, `city`, `sector`, `sort`; see Alumni directory), **every matching user, not only the current page** (`page` is ignored). A wrong parameter gives `400`, like `GET /api/users`.
- **Columns:** `Name`, `Email`, `Role`, `Graduation year`, `Company`, `Job title`, `City`, `Sector` (the typed sector for `Other`). Nothing else: never `passwordHash`, `googleId`, sessions or tokens (the model selects only these columns).
- **Format:** UTF-8 **with a BOM** (so Excel shows ç, ğ, ı, ö, ş, ü), comma-separated, `CRLF` line ends, a header row; a cell with a comma, a quote or a line break is quoted, quotes doubled (RFC 4180).
- **CSV injection:** a cell that starts with `=`, `+`, `-`, `@` (or a tab or carriage return) gets a leading apostrophe `'`, so a spreadsheet shows it as text and never runs it as a formula.
- **Answer:** `200`, `Content-Type: text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="alumnest-users-YYYY-MM-DD.csv"`, `Cache-Control: no-store`. Not logged in: `401`; not an admin: `403` (JSON, like every endpoint).

### Register rules (Week 10)

These rules are checked in one place, `UserModel.register` (`models/User.ts`), for both the `/register` page and `POST /api/register`. They are listed in the validation table above, marked "register". Every broken rule is collected: the page shows each one under its field, and the API answers `400` with the first one (a taken email gives `409`).

1. **Full name:** required, not empty after trimming.
2. **Email:** required, trimmed and lowercased, a valid format, and unique among users.
3. **Password:** at least 8 characters. It is hashed with bcrypt and only the hash is stored in `passwordHash`; the password itself is never stored or logged.
4. **Confirm password:** must match the password. It is only checked, never stored.
5. **Role:** must be `ALUMNI` or `STUDENT`. `ADMIN` can't be chosen (see the Roles section).
6. **Graduation year:** required for `ALUMNI` (4 digits, 1950 to the current year); not allowed for `STUDENT`.
7. **School:** optional.

On the page, the messages are in plain words: "Password must be at least 8 characters.", "The passwords don't match.", "Choose Alumni or Student.", and "An account with this email already exists." for a taken email. An `ALUMNI` account gets `isAlumni: true`. No `age` is asked for, so registered users have none.

**Error responses (JSON API):** `{ "error": "...", "field": "..." }`. `field` is present only when one field is to blame. The status codes are:

- `400`: validation failed, or the body can't be read;
- `404`: unknown id or unknown `/api` path, always `{ "error": "Not found", "reason": "..." }` (for example `"User 9999 does not exist"`, `"No route GET /api/banana"`), never with `field` (Week 7, built in `lib/notFound.ts`);
- `409`: conflict, the email is already used by another user (`{ "error": "\"email\" is already used by another user.", "field": "email" }`), on POST, PUT and PATCH `/api/users`; or the user already applied to this posting (`field: "jobPostingId"`), on POST `/api/jobs/:id/applications`;
- `415`: unsupported `Content-Type`;
- `500`: unexpected error (for example the database is down), always `{ "error": "Internal server error" }` with no internal details; the full error is printed only in the server's terminal and appended to `logs/error.log` (Week 7, in `lib/withLogger.ts`).

Successful requests return `200`, `201` (created) or `204` (deleted). The web pages show the message under the field instead, in plain words (`"fullName" is required.` becomes "Full name is required."; the API keeps its exact messages). An unknown or invalid id in a page URL (`/users/9999`, `/users/abc`) shows the 404 page (`app/not-found.tsx`), and a page that fails on the server (for example while the database is down) shows the 500 page (`app/error.tsx`), never the error itself (Week 9).

**Null characters:** text holding U+0000 (`%00` in a URL, `\u0000` in JSON) is refused before it reaches the database, which can't store it (it used to give a `500`). One helper, `lib/nullChar.ts`, used in three places: API bodies (`parseBody`: `400` `"<field>" can't contain the null character.`), the directory's URL query (`parseDirectoryQuery`: `400` on the API, the filter is ignored on `/users`) and every model's validation (the forms show the message under the field).

---

## 📨 Input Formats

| Content-Type | Accepted for POST, PUT, PATCH |
| --- | --- |
| `application/json` | Yes |
| `multipart/form-data` | Yes |
| `application/x-www-form-urlencoded` | Yes |
| Anything else, or none | No: `415` |

- Only the part before `;` counts (`application/json; charset=utf-8` works), and case doesn't matter.
- GET and DELETE read no body.
- The `/users` and `/announcements` web forms are server actions that send form data.

---

## 🔗 Relationships and ER Diagram

`announcements` has no relationship with any other table: it doesn't store a user id. The other three tables are related through foreign keys in the database (migration `20261021223924_add_job_postings_applications`):

| Relationship | Type | How |
| --- | --- | --- |
| `users` → `job_postings` | One-to-many | One user has many job postings; each posting belongs to exactly one user (`job_postings.userId`, required). |
| `users` → `sessions` (Week 10) | One-to-many | A user can be logged in on several browsers at once; each session belongs to exactly one user (`sessions.userId`, required). |
| `users` → `password_resets` (Week 11) | One-to-many | A user can ask for several reset links; each belongs to exactly one user (`password_resets.userId`, required). |
| `users` ↔ `job_postings`, through `applications` | Many-to-many | A user can apply to many postings, and a posting can get applications from many users. Each `applications` row links one user (`userId`) to one posting (`jobPostingId`), and the unique pair (`userId`, `jobPostingId`) allows only one application per user and posting. |

### Delete rules

| Foreign key | `ON DELETE` | What it means | Reason |
| --- | --- | --- | --- |
| `job_postings.userId` → `users.id` | `CASCADE` | Deleting a user also deletes their job postings. | A posting has no meaning without its owner, so we avoid orphan postings. This matches how applications are handled. |
| `applications.userId` → `users.id` | `CASCADE` | Deleting a user also deletes their applications. | An application has no meaning without the user who made it. |
| `applications.jobPostingId` → `job_postings.id` | `CASCADE` | Deleting a posting also deletes the applications to it. | An application has no meaning without the posting it is for. |
| `sessions.userId` → `users.id` (Week 10) | `CASCADE` | Deleting a user also deletes their sessions. | A deleted user must not stay logged in. |
| `password_resets.userId` → `users.id` (Week 11) | `CASCADE` | Deleting a user also deletes their reset tokens. | A token for a deleted user has no meaning. |

Deleting a user therefore removes their postings, the applications to those postings, and their own applications to other postings.

`isAlumni` and `graduationYear` are shown on the `/users` pages (Week 9) and set only by register (Week 10); `/api/users` and the `/users` forms don't use them. `job_postings` and `applications` exist in the database and have models (`models/JobPosting.ts`, `models/Application.ts`); job postings can be listed and created through `/api/users/:id/jobs`, and applications through `/api/jobs/:id/applications` and `/api/users/:id/applications`. The `/users/:id` page shows a user's job postings (read-only); there are no pages for applications yet. Each foreign key also has `ON UPDATE CASCADE` (Prisma's default); ids are never changed, so it has no effect.

```mermaid
erDiagram
    USERS ||--o{ JOB_POSTINGS : "posts"
    USERS ||--o{ APPLICATIONS : "applies with"
    USERS ||--o{ SESSIONS : "logs in with"
    USERS ||--o{ PASSWORD_RESETS : "resets with"
    JOB_POSTINGS ||--o{ APPLICATIONS : "receives"
    USERS {
        int id PK "SERIAL"
        text fullName "required"
        text email UK "required, unique"
        int age "optional since Week 10"
        text school "optional"
        boolean isAlumni "required, default false (set by register)"
        int graduationYear "optional (set by register for ALUMNI)"
        Role role "required, ADMIN ALUMNI STUDENT, default STUDENT"
        text passwordHash "optional (Week 11), bcrypt hash, never in output"
        text googleId UK "optional (Week 11), Google sub"
        text currentCompany "optional (Week 11)"
        text jobTitle "optional (Week 11)"
        text city "optional (Week 11)"
        text sector "optional (Week 11), one of 14"
        text sectorOther "optional (Week 11), only for Other, max 60"
        text linkedinUrl "optional (Week 11), https linkedin.com"
        text bio "optional (Week 11), max 500"
    }
    ANNOUNCEMENTS {
        int id PK "SERIAL"
        text title "required"
        text message "required (content in the app model)"
        timestamptz postedAt "required, default now() (createdAt in the app model)"
    }
    JOB_POSTINGS {
        int id PK "SERIAL"
        int userId FK "required, users.id, ON DELETE CASCADE"
        text title "required"
        text company "required"
        text city "optional"
        text description "optional, long text"
        timestamptz createdAt "required, default now()"
    }
    APPLICATIONS {
        int id PK "SERIAL"
        int userId FK, UK "users.id, ON DELETE CASCADE; unique with jobPostingId"
        int jobPostingId FK, UK "job_postings.id, ON DELETE CASCADE"
        text status "required, default applied"
        timestamptz createdAt "required, default now()"
    }
    SESSIONS {
        int id PK "SERIAL"
        text tokenHash UK "required, SHA-256 of the token, never in output"
        int userId FK "required, users.id, ON DELETE CASCADE"
        timestamptz expiresAt "required, 7 days after login"
        timestamptz createdAt "required, default now()"
    }
    PASSWORD_RESETS {
        int id PK "SERIAL"
        int userId FK "required, users.id, ON DELETE CASCADE"
        text tokenHash UK "required, SHA-256 of the token, never in output"
        timestamptz expiresAt "required, 1 hour after the request"
        timestamptz usedAt "optional, set when used (single use)"
        timestamptz createdAt "required, default now()"
    }
```

---

## 🛡️ Data Access Rule

**Only the models touch the data.**

- Only the model files (`models/User.ts`, `models/Announcement.ts`, `models/JobPosting.ts`, `models/Application.ts`, `models/Session.ts` since Week 10, and `models/PasswordReset.ts` since Week 11) use the Prisma Client. Records can only be read or changed through the model functions: `getAll`, `getById`, `create`, `update`, `replace` and `remove`, plus the read-only `count` (users, announcements, job postings) and `getLatest` (announcements, job postings) used by the homepage through `controllers/HomeController.ts`, and the read-only `getAllWithStatus` and `getProfile` (users with `isAlumni` and `graduationYear`) used by the `/users` pages through `controllers/UserDirectoryController.ts` (Week 9).
- **`passwordHash` never leaves the model (Week 10).** It is written by `UserModel.create` and `UserModel.register`, and read only inside `UserModel.authenticate` to compare it with bcrypt; every other query selects named columns without it, and no model function returns it, so no controller, API answer or page can show it. The same goes for `sessions.tokenHash`: only `models/Session.ts` uses it, to look a session up; and for `password_resets.tokenHash` (Week 11), used only by `models/PasswordReset.ts`. Prisma's error messages print a failed query's arguments, so the model scrubs bcrypt hashes from any error before rethrowing it, and `withLogger` redacts them again before the terminal and `logs/error.log` (`lib/redact.ts`).
- **Controllers** call the model functions, and **pages and server actions** call the controllers.
- **View components** only receive records as props. They import the `User`, `Announcement` and `JobPosting` *types*, never the models.

This is what kept the move to PostgreSQL small. The storage code lives in the two model files, which now call Prisma Client (`lib/prisma.ts`) instead of arrays. The model functions became asynchronous, so the only other change was an `await` in the controllers, pages and server actions that call them.

---

## ⚖️ Differences between this design and the current code

Nothing in this table is hidden or presented as done. "Current code" means the models, the API, the views, `prisma/schema.prisma` and the `init` migration as they are now.

| Item | Design (this document) | Current code |
| --- | --- | --- |
| Announcement body field | `message` | `message` in the database; still `content` in the API JSON, forms, views and Swagger. The model maps `content` ↔ `message`. |
| Announcement date field | `postedAt`, `timestamptz(3)`, default `now()` | `postedAt` in the database, set by `DEFAULT now()`; still `createdAt` (an ISO string) in the API JSON, views and Swagger. The model maps `createdAt` ↔ `postedAt`. |
| `job_postings.title` length | At most 120 characters (Week 7) | Checked only in the model (`400`); the column is still `text` with no length limit, and no migration was made for it |
| Announcement `author` | Not in the design | Not in the database. Still accepted by the API and the forms (and validated: it must be a non-empty string if sent), but **never stored and never returned**. Swagger and the form still show it. |
| `users.isAlumni` | `boolean`, required, default `false` | In the database; read by `UserModel.getAllWithStatus` and `getProfile` for the `/users` pages (Week 9); set by register (`true` for `ALUMNI`) and returned by `POST /api/register` (Week 10); not in `/api/users` or the `/users` forms (users created there get `false`) |
| `users.graduationYear` | `integer`, optional | In the database; read by `UserModel.getAllWithStatus` and `getProfile` for the `/users` pages (Week 9); set by register for `ALUMNI` and returned by `POST /api/register` (Week 10); not in `/api/users` or the `/users` forms |
| `users.age` | Optional since Week 10 | **Matches:** nullable in the database (migration `20261125065612_add_user_roles_and_passwords`). `/api/users` and the `/users` form still require it; registered users have none, and the API leaves the key out |
| Development seed | Fake data for development, run by `npx prisma db seed` | **Matches:** `prisma/seed.mts` with four Faker factories empties `sessions` too (everyone is logged out) and inserts 40 fake users (graduates with career info) plus the 3 demo accounts (one `ADMIN`), 5 fake announcements, 25 job postings and 30 applications into the database. The app shows these rows on its pages and in the API. |
| Where the app keeps data | PostgreSQL tables | **Matches:** the models use Prisma Client (`lib/prisma.ts`) with the pg adapter. The in-memory arrays and sample data are gone. |
| Email uniqueness | Unique | **Matches:** the database index `users_email_key` decides, and the API answers `409`. Emails are stored in lowercase, so the case-sensitive index works like a case-insensitive rule. Rows saved before this change (none after `npx prisma db seed`) could still have capital letters. |
| `age > 0` | Whole number greater than 0 | Checked only in the model; there is no `CHECK` constraint in the database |
| Form conversion of new fields | `isAlumni` would come from a checkbox, `graduationYear` from a number field | `formDataToObject` converts `age`, `userId`, `jobPostingId` and `graduationYear` (register, Week 10); nothing converts `isAlumni` from form text (register sets it from the role) |
| Image version | PostgreSQL with a fixed version | **Matches:** `docker-compose.yml` uses the exact tag `postgres:17.11-alpine` (until 2026-10-22 it was `postgres:17-alpine`, which fixed only the major version) |
| Hosted database | This design runs PostgreSQL 17 in Docker | The README's Upcoming list still names Supabase (hosted PostgreSQL) with Prisma as the database |
| `job_postings` table | `id`, `userId` (FK to `users.id`, `ON DELETE CASCADE`), `title`, `company`, `city`, `description`, `createdAt` | **In the database** (migration `20261021223924_add_job_postings_applications`), with `models/JobPosting.ts` and the API `GET`/`POST /api/users/:id/jobs` (the user comes from the URL). No update or delete endpoint yet; the `/users/:id` page shows a user's postings (read-only). |
| `applications` table | Links users and postings (many-to-many), `status` default `'applied'`, unique (`userId`, `jobPostingId`), `ON DELETE CASCADE` on both foreign keys | **In the database** (migration `20261021223924_add_job_postings_applications`), with `models/Application.ts` and the API `POST`/`GET /api/jobs/:id/applications` and `GET /api/users/:id/applications` (a repeated pair gives `409`). No update or delete endpoint and no pages yet. |
| Relationships and foreign keys | `users` 1–n `job_postings`; `users` n–m `job_postings` through `applications` | **Matches** in the database (three foreign keys, all `ON DELETE CASCADE`). The app uses them: `/api/users/:id` and the `/users/:id` page load a user with their job postings, and the application endpoints list applicants with their names and a user's applications with the posting. |
| `sessions` table, login and logout (Week 10) | `sessions` (`tokenHash`, `userId` FK with `ON DELETE CASCADE`, `expiresAt`, `createdAt`), a generic login error, 7-day sessions, an `httpOnly` cookie (see Login and sessions) | **Matches:** migration `20261125071955_add_sessions`, `models/Session.ts`, `lib/session.ts`, `UserModel.authenticate` (with a dummy bcrypt compare for an unknown email), the `/login` page, the Log out button in the header, and `POST /api/login`, `POST /api/logout`, `GET /api/me`. Not built: rate limiting, email verification, password reset |
| Separate Alumni table | Not in the design: alumni are users with `isAlumni` and `graduationYear` | Not in the code either. The old version of this document planned a separate `Alumni` table, and this design replaces that plan. |
| `users.role` (Week 10) | Enum `Role` (`ADMIN`, `ALUMNI`, `STUDENT`), required, default `STUDENT` | **Matches** in the database (migration `20261125065612_add_user_roles_and_passwords`; existing rows: user 1 `ADMIN`, else `ALUMNI` or `STUDENT` by `isAlumni`). Set by register and returned by `POST /api/register`; `/api/users` and the `/users` form give `STUDENT`. Changed by an admin on `/admin/users` or with `PATCH /api/users/:id/role`, and by `npm run make-admin` (Week 10); the seed makes no `ADMIN` any more. Not shown in `/api/users` |
| `users.passwordHash` (Week 10) | `text`, required, a bcrypt hash; never in any API or page output | **Matches:** in the database; hashed with `bcryptjs` (cost 10) by `UserModel.register`; read only by `UserModel.authenticate` to compare it, and never returned or logged. Existing and seeded rows have the hash of the **demo-only** password `homecoming-demo`; users created by `/api/users` or the `/users` form get the hash of a random, unknown password |
| Role permissions (Week 10) | `ADMIN` manages users, announcements and job postings; `ALUMNI` edits their own profile; everyone views the directory; only `STUDENT` and `ALUMNI` apply (Week 11; see the Roles section) | **Matches** (Week 10): the Access rules, from one map (`lib/access.ts`) and one guard (`lib/guard.ts`) used by every page, form and API endpoint, plus `proxy.ts` for the first check of pages. Applying always uses the session user, and admins can't apply (the `member` rule) |
| Admin panel and safety rules (Week 10) | `/admin` and `/admin/users`, admin only; an admin can't delete themselves; the last admin can't be demoted or deleted | **Matches:** `app/admin/`, `controllers/AdminController.ts`, `PATCH /api/users/:id/role`; the safety rules are in `UserModel.remove` and `UserModel.changeRole` (one transaction that locks the admin rows), so they also hold for `DELETE /api/users/:id` and the Delete button on `/users`. `/admin/announcements`, `/admin/jobs` and `/admin/applications` are built too (part 2). The "last admin can't be deleted" rule can only be reached by a script: through the site, the only admin who could delete the last admin is that admin, and the self-delete rule stops it first |
| Mail (Week 11) | Controller → `MailService` → `MailtrapProvider` (sandbox API); `/admin/mail` and `POST /api/mail/test`, admin only; settings in `.env`; no table (see Mail) | **Matches:** the test mail, the welcome mail after register and the reset-password mail are sent through `MailService` |
| Login with Google (Week 11) | `users.googleId` (unique, optional), `users.passwordHash` optional; state cookie, verified emails only, link by email, new users to a profile step (see Login with Google) | **Matches:** migration `20261202180701_add_google_login`, `providers/GoogleAuthProvider.ts`, `services/GoogleAuthService.ts`, `controllers/GoogleAuthController.ts`, `GET /login/google`, `GET /login/google/callback`, `/login/google/complete`, `components/GoogleLoginButton.tsx`. Not built: rate limiting |
| `password_resets` table and password reset (Week 11) | `id`, `userId` (FK, `ON DELETE CASCADE`), `tokenHash`, `expiresAt`, `usedAt`, `createdAt`; 32-byte token, only its SHA-256 hash stored, 1 hour, single use; the same answer for every email; all sessions deleted on success | **Matches:** migration `20261202154135_add_password_resets`, `models/PasswordReset.ts`, `services/PasswordResetService.ts`, `/forgot-password`, `/reset-password`, `POST /api/forgot-password`, `POST /api/reset-password`. Not built: rate limiting |
| Register page and rules (Week 10) | Full name, email, password (8+), confirm password, role (`ALUMNI` or `STUDENT`), graduation year (`ALUMNI` only), optional school (see Register rules) | **Matches:** the `/register` page and `POST /api/register` both use `UserModel.register` (Week 10). The `/users` form and `/api/users` still create users with `fullName`, `email`, `age` and `school`, without a password of their own |

---

Back to [README.md](README.md)

---

## 📎 Appendix: project reference (moved from the README)

Detail that used to be in the README. Setup and deployment are in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md), which also has the mail and Google setup.

### 📖 About

Alumnest, the web-based alumni tracking system, is a centralized platform built to strengthen the connection between Istanbul University and its graduates, since universities frequently lose contact with students after graduation. It aims to replace scattered, department-by-department record-keeping with one central database, keep alumni information current through user-driven profile updates, and help current students and graduates connect for mentorship and professional networking.

All project decisions and progress, including architecture, design and each round of development, are documented and version-controlled in this repository as the semester unfolds.

---

### 🎓 Prior Coursework: System Analysis & Design

The analysis and design of this system were completed earlier in the **System Analysis and Design** course. There we produced the full documentation (requirements, use cases, process models, ERD, UI mockups and UML diagrams) and also developed a working system. This Web Programming project carries that work forward into working code. Where it differs from the original design (see Current Limitations), the difference is stated explicitly.

### ✨ Features

This project is being built incrementally over the semester. Status is updated weekly.

- [x] **Week 2:** Next.js setup, first routes (`/hello`, `/hello/:name`, `/sum/:a/:b`), home and About pages
- [x] **Week 3:** Users JSON API with full CRUD (`/api/users`), health check, Swagger UI
- [x] **Week 4:** MVC refactor (one model, two controllers, view components), `/users` web pages with list, create, view, edit and delete, and an Announcements module (model, two controllers, routes, `/announcements` pages)
- [x] **Week 5:** Docker setup (Dockerfile and Docker Compose), a PostgreSQL container with a persistent volume, and the data design documentation (`ddd.md`)
- [x] **Week 6:** Job postings and applications: two new tables (migration and seed), their API (`/api/users/:id/jobs`, `/api/jobs/:id/applications`, `/api/users/:id/applications`) and a user's job postings on the `/users/:id` page
- [x] **Week 7:** Validation rules for job postings (title required, at most 120 characters), a request logger (`withLogger`), one JSON 404 shape with a reason for the whole API (with a catch-all route), a safe `500` answer for unexpected errors, an error log file (`logs/error.log`) and one generic 404 page for the website
- [x] **Week 9:** A design system and a new look under the name **Alumnest**: a brand kit ([BRAND.md](BRAND.md)) and design rules ([DESIGN.md](DESIGN.md)), one stylesheet built from CSS variables, one shared layout, a livelier homepage with real numbers and the latest announcements and job postings, redesigned users, announcements and About pages, designed 404 and 500 pages, subtle motion (off for `prefers-reduced-motion`), and one of each component (card, button hover, link, table, form, empty state)
- [x] **Week 10:** Roles and register: a `role` for every user (`ADMIN`, `ALUMNI`, `STUDENT`) and a `passwordHash` (bcrypt, through `bcryptjs`) in a new migration; a `/register` page (in the shared layout, with a "Register" link in the navigation) and `POST /api/register`, both following the register rules in [ddd.md](ddd.md); the password hash is never returned, shown or logged. The role permissions come later (see Upcoming)
- [x] **Week 10:** Login and logout: a `sessions` table (new migration) holding only the SHA-256 hash of each session token; a `/login` page; a "Log out" button in the header, which shows "Log in" and "Register" or the logged-in user's name; and `POST /api/login`, `POST /api/logout` and `GET /api/me`. Sessions last 7 days in an `httpOnly` cookie, and an unknown email and a wrong password get the same answer ("Email or password is wrong.")

- [x] **Week 10:** Access rules: every page, form and API endpoint is public, logged in, owner or admin, or admin only (Week 11 adds student or alumni, for applying), from one rules map (`lib/access.ts`) and one guard (`lib/guard.ts`: `withAuth` for the API, `guardPage` for pages, `guardForm` for server actions; `proxy.ts` sends visitors without a cookie to `/login?next=...` with `303`); a designed 403 page; `401`/`403` JSON for the API; applying always uses the session user; registering logs you in; buttons you may not use are hidden. See Access rules below and in [ddd.md](ddd.md)
- [x] **Week 10:** Admin panel, part 1: `/admin` (a dashboard with users by role and the counts) and `/admin/users` (change a role, edit, delete), admin only, with an "Admin" link in the header for admins; `PATCH /api/users/:id/role`; safety rules in the model (an admin can't delete themselves, the last admin can't be demoted or deleted); `npm run make-admin -- <email>`, and the seed no longer creates an admin
- [x] **Week 10:** Admin panel, part 2: `/admin/announcements` (create, edit, delete), `/admin/jobs` (every posting with its owner; create for a chosen owner, edit, delete) and `/admin/applications` (applicant, posting, status; change the status to applied, reviewed, hired or rejected, anything else is refused; delete), admin only, linked from the cards on `/admin`
- [x] **Week 10:** Navigation by role: one menu list (`lib/navigation.ts`) built from the access rules, so the header shows only pages you may open (logged out: Home, About, Announcements, Log in, Register; logged in: also Users and Jobs, and your name, which opens My profile, My applications and Log out (admins: My profile and Log out only) (Week 11; before that they were separate items with a role label); admins also Admin), with the current page marked (`aria-current="page"`). See Navigation in [ddd.md](ddd.md)
- [x] **Week 10:** My pages: `/me` (My profile: your details with a role label, an edit form for full name, school and graduation year, and Change password, which logs out your other devices) and `/me/applications` (your applications with title, company, status and date, Withdraw, or "No applications yet."), always for the logged-in user only; the menu's "My profile" now links to `/me`, next to "My applications"
- [x] **Week 10:** Jobs: `/jobs` (logged in, "Jobs" in the menu) lists every job posting, newest first, with title, company, city and who posted it, and an Apply button, or a disabled "Applied" once you applied; applying is always as the logged-in user with status `applied`, a second application to the same posting is refused, and "No postings yet." when there are none
- [x] **Week 11:** Mail through an outside service (Mailtrap's Email Sandbox), built in three layers: Controller -> `MailService` (`services/`) -> `MailtrapProvider` (`providers/`); `/admin/mail` (admin only, "Mail" on `/admin`) sends a test mail (recipient, subject, message) and shows the result under the form; `POST /api/mail/test` does the same as JSON (Swagger, logger). Settings in `.env`; without them the app still runs and says what is missing. See Layers and Outside services below
- [x] **Week 11:** Welcome mail and password reset: after a successful registration a short welcome mail is sent (a failed mail never stops registration; it is only logged). A new `password_resets` table (migration `20261202154135_add_password_resets`), `/forgot-password` ("Forgot your password?" on `/login`; always the same answer, "If this email has an account, we sent a link.") and `/reset-password?token=...` (new password and confirm; a wrong, expired or used link says so), with `POST /api/forgot-password` and `POST /api/reset-password`. Tokens are 32 random bytes, only their SHA-256 hash is stored, valid 1 hour, single use; a reset logs the user out on every device. See Password reset below
- [x] **Week 11:** Login with Google (OAuth 2.0): "Log in with Google" on `/login` and `/register` (an outlined button under an "or" line) -> `GET /login/google` (a state cookie, then Google) -> `GET /login/google/callback` (checks the state, accepts only verified emails, logs in a linked account or links one with the same email). Migration `20261202180701_add_google_login` adds `users.googleId` and makes `passwordHash` optional (an account made with Google has no password and gets the same generic login error). A new person finishes on `/login/google/complete` (full name, Alumni or Student, graduation year, school; the Google email read-only), gets an account with no password and is logged in. After login: the `next` page, else home. See Login with Google below
- [x] **Week 11:** A new look, "bright editorial" (layout and colours only, no logic changes): new colours, type and shapes in [BRAND.md](BRAND.md) and [DESIGN.md](DESIGN.md), a floating frosted header, a centred homepage hero with feature sections and questions, a dense footer, and new screenshots in [docs/design/](docs/design/)
- [x] **Week 11:** Career info on profiles: optional current company, job title, city, sector (one of 14; with "Other" the person types their own in "Your sector", migration `20261208140000_add_sector_other`), LinkedIn address and a bio of up to 500 characters (migration `20261208120000_add_career_info`), checked on the server and edited on `/me`, `/users/:id/edit` and `PUT`/`PATCH /api/users/:id`, shown on `/users/:id`. The seed gives graduates realistic career values and adds three demo accounts (see Demo accounts)
- [x] **Week 11:** Alumni Directory on `/users`: search by name or company, filters for role, graduation year, city and sector (the options come from the saved data), sort by name A–Z or graduation year (newest first), 10 per page, a count, Clear filters and an empty state. All on the server and in the URL, so a filtered list can be shared; `GET /api/users` takes the same parameters (see Alumni Directory). Emails are shown only to admins and to the user themselves
- [x] **Week 12:** Ready for Coolify (Docker, Traefik in front, PostgreSQL in its own container): a production `Dockerfile` (multi-stage, non-root, `HEALTHCHECK` on `/api/health`), a start script that applies the migrations, can seed an empty database (`SEED_DEMO=true`) and can make the first admin (`ADMIN_EMAIL`), `/api/health` with a database check, and safe reverse-proxy settings (secure cookies only with an `https` `APP_URL`, the client IP and protocol from the proxy's headers). See Deploy with Coolify
- [x] **Week 12:** CI and the Render Blueprint: GitHub Actions builds the image on every push and pull request to `main` and checks that it starts and `/api/health` answers `200`; `render.yaml` creates the web service and a free PostgreSQL 17 on Render, which deploys only commits whose checks pass. See Deploy on Render
- [x] **Week 11:** Admin statistics on `/admin/stats` (totals, the employed share, alumni per graduation year and per sector, top 10 cities and companies, as plain CSS bars with their numbers as text) and CSV export of the directory ("Download CSV" on `/users` and `GET /api/users/export.csv`, admin only, the current filters, safe against CSV injection; see Admin statistics and CSV export)

#### Upcoming

- [ ] **Mentorship:** connect current students with graduates
- [ ] **Events & Reunions, Careers & Jobs, News & Success Stories, Contact** pages (shown as "Coming soon" on the home page today)
- [ ] **Accounts:** email verification, and rate limits kept in a shared store (they are in memory today)

### 🛠️ Tech Stack

| Category | Technology | Notes |
| --- | --- | --- |
| Language | TypeScript | TypeScript 7 for type checking; the TypeScript 6 API is installed alongside it because ESLint needs it |
| Framework | Next.js 16 (App Router), React 19 | Pages, API routes and server actions all live in `app/` |
| Runtime | Node.js | Developed with Node.js 24 |
| Architecture | MVC | Models in `models/`, API and web controllers in `controllers/`, React view components in `components/` |
| Data storage | PostgreSQL, through the four models (`models/User.ts`, `Announcement.ts`, `JobPosting.ts`, `Application.ts`) | Data is kept when the server or the containers restart |
| Database | PostgreSQL 17 in Docker | Runs as a container with a volume; the app reads and writes it |
| Migrations | Prisma Migrate | Creates the database tables |
| ORM | Prisma Client with `@prisma/adapter-pg` | Used by the models through one shared client in `lib/prisma.ts` |
| Logging and errors | `lib/withLogger.ts` and `lib/notFound.ts` (Week 7) | One log line per API request, one JSON 404 shape, a safe `500` answer and `logs/error.log`; password hashes are redacted from every log (`lib/redact.ts`, Week 10) |
| Password hashing | `bcryptjs` (Week 10) | Pure JavaScript bcrypt (no native build), cost 10; only the hash is stored |
| Sessions | `lib/session.ts`, `models/Session.ts` (Week 10) | No extra service: a `sessions` table and an `httpOnly` cookie; the token is 32 random bytes and only its SHA-256 hash is stored (`node:crypto`) |
| Mail (Week 11) | Mailtrap Email Sandbox API, through `fetch` | No extra package and no SMTP: `providers/MailtrapProvider.ts` sends one HTTPS request; `services/MailService.ts` holds the logic |
| API documentation | OpenAPI 3.0 + Swagger UI | The spec is written in `app/api/swagger/openapi.ts`; Swagger UI is loaded from the unpkg CDN, so it needs an internet connection |
| Code quality | ESLint 9 with `eslint-config-next` | Next.js core-web-vitals and TypeScript rules |
| Package manager | npm | |
| Containerization | Docker and Docker Compose | Runs the app in a container |
| Version control | Git and GitHub | One commit per task, with the week in the message (for example "Week 4: ...") |

### 📁 Project Structure

Every file that is committed to the repository, with what it does:

```
alumni/
├── app/                                  # Next.js App Router: a file's folder path is its URL
│   ├── layout.tsx                        # The one layout: "Alumnest" wordmark, navigation, one centred column, footer; loads the fonts; reads the logged-in user for the header
│   ├── page.tsx                          # Home page (/): hero band, real counts (count up once), the 3 newest announcements and job postings, "Coming soon"
│   ├── forbidden.tsx                     # The 403 page (Week 10): "Your account can't open this page.", shown by the access guard
│   ├── not-found.tsx                     # The one 404 page of the website: unknown URLs (/banana) and unknown ids (/users/9999) (Week 7, designed in Week 9)
│   ├── error.tsx                         # The 500 page of the website (inside the layout): "Something went wrong on our side.", Try again (Week 9)
│   ├── global-error.tsx                  # The 500 page used only if the root layout itself fails; brings its own <html>, styles and fonts (Week 9)
│   ├── globals.css                       # The one stylesheet, built from the DESIGN.md variables (colours, fonts, spacing, radius)
│   ├── admin/                            # The admin panel (Week 10), admin only
│   │   ├── page.tsx                      # /admin: the dashboard (users by role, counts, sections)
│   │   ├── stats/page.tsx                # /admin/stats (Week 11): totals and CSS bar lists (AdminController.stats)
│   │   ├── mail/                         # /admin/mail (Week 11): send a test mail
│   │   │   ├── page.tsx                  # The page: missing-settings notice and the test mail form
│   │   │   └── actions.ts                # Server action: adminSendTestMailAction (guardForm) -> AdminMailController
│   │   └── users/
│   │       ├── page.tsx                  # /admin/users: users with role dropdown, Edit, Delete and the safety-rule messages
│   │       └── actions.ts                # Server actions: changeRoleAction, adminDeleteUserAction (guardForm)
│   ├── about/
│   │   └── page.tsx                      # About page (/about): what the system is for
│   ├── login/                            # The login page (Week 10)
│   │   ├── page.tsx                      # /login: "Log in" with the login form
│   │   ├── actions.ts                    # Server actions: loginAction (303 to /) and logoutAction (the header's Log out button)
│   │   └── google/
│   │       ├── route.ts                  # GET /login/google → GoogleAuthController.start: state cookie, 303 to Google (Week 11)
│   │       ├── callback/route.ts         # GET /login/google/callback → GoogleAuthController.callback (Week 11)
│   │       └── complete/                 # /login/google/complete: "Complete your profile" for a new Google user (Week 11)
│   │           ├── page.tsx              # The form (RegisterForm in Google mode), or back to /login without the cookie
│   │           └── actions.ts            # completeGoogleAction (account, session, next) and cancelGoogleAction
│   ├── forgot-password/                  # The forgot-password page (Week 11)
│   │   ├── page.tsx                      # /forgot-password: one email field, always the same answer
│   │   └── actions.ts                    # Server action: forgotPasswordAction -> PasswordResetController
│   ├── reset-password/                   # The reset-password page (Week 11)
│   │   ├── page.tsx                      # /reset-password?token=...: new password and confirm, or why the link doesn't work
│   │   └── actions.ts                    # Server action: resetPasswordAction -> PasswordResetController
│   ├── register/                         # The register page (Week 10)
│   │   ├── page.tsx                      # /register: "Create an account" with the register form
│   │   └── actions.ts                    # Server action: UserController.register, then 303 to /users/:id

│   ├── users/                            # The users web pages (HTML)
│   │   ├── page.tsx                      # /users: users table and the "Add a user" form
│   │   ├── actions.ts                    # Server actions for the forms: create, update and delete
│   │   └── [id]/                         # [id] is the user's id from the URL
│   │       ├── page.tsx                  # /users/:id: one user's details, with Edit and Delete, and their job postings
│   │       └── edit/
│   │           └── page.tsx              # /users/:id/edit: the edit form, filled with the user's data
│   ├── announcements/                    # The announcements web pages (HTML)
│   │   ├── page.tsx                      # /announcements: announcements table and the "Add an announcement" form
│   │   ├── actions.ts                    # Server actions for the forms: create, update and delete
│   │   └── [id]/                         # [id] is the announcement's id from the URL
│   │       ├── page.tsx                  # /announcements/:id: one announcement's details, with Edit and Delete
│   │       └── edit/
│   │           └── page.tsx              # /announcements/:id/edit: the edit form, filled with the current values
│   ├── api/                              # JSON API routes
│   │   ├── [[...slug]]/
│   │   │   └── route.ts                  # Any unknown /api path, any method: 404 { "error": "Not found", "reason": "No route GET /api/..." } (Week 7)
│   │   ├── health/
│   │   │   └── route.ts                  # GET /api/health: 200 {"status":"ok"} after a database check, 503 when it fails (Week 12)
│   │   ├── register/
│   │   │   └── route.ts                  # POST /api/register → ApiUserController.register (Week 10)
│   │   ├── login/
│   │   │   └── route.ts                  # POST /api/login → ApiAuthController.login (Week 10)
│   │   ├── logout/
│   │   │   └── route.ts                  # POST /api/logout → ApiAuthController.logout (Week 10)
│   │   ├── me/
│   │   │   └── route.ts                  # GET /api/me → ApiAuthController.me (Week 10)
│   │   ├── forgot-password/
│   │   │   └── route.ts                  # POST /api/forgot-password → ApiPasswordResetController.forgot (Week 11)
│   │   ├── reset-password/
│   │   │   └── route.ts                  # POST /api/reset-password → ApiPasswordResetController.reset (Week 11)
│   │   ├── users/export.csv/
│   │   │   └── route.ts                  # GET /api/users/export.csv → ApiUserController.exportCsv (Week 11, admin only)
│   │   ├── mail/
│   │   │   └── test/
│   │   │       └── route.ts              # POST /api/mail/test → ApiMailController.sendTest (Week 11, admin only)
│   │   ├── users/
│   │   │   ├── route.ts                  # GET and POST /api/users → ApiUserController
│   │   │   └── [id]/
│   │   │       ├── route.ts              # GET, PUT, PATCH and DELETE /api/users/:id → ApiUserController
│   │   │       ├── jobs/
│   │   │       │   └── route.ts          # GET and POST /api/users/:id/jobs → ApiUserJobController
│   │   │       └── applications/
│   │   │           └── route.ts          # GET /api/users/:id/applications → ApiApplicationController
│   │   ├── applications/
│   │   │   └── [id]/
│   │   │       └── route.ts              # PATCH /api/applications/:id: change the status (posting owner or admin) (Week 10)
│   │   ├── jobs/
│   │   │   └── [id]/
│   │   │       └── applications/
│   │   │           └── route.ts          # GET and POST /api/jobs/:id/applications → ApiApplicationController
│   │   ├── announcements/
│   │   │   ├── route.ts                  # GET and POST /api/announcements → ApiAnnouncementController
│   │   │   └── [id]/
│   │   │       └── route.ts              # GET, PUT, PATCH and DELETE /api/announcements/:id → ApiAnnouncementController
│   │   └── swagger/
│   │       ├── route.ts                  # GET /api/swagger: the Swagger UI page
│   │       ├── openapi.ts                # The OpenAPI description of every route
│   │       └── openapi.json/
│   │           └── route.ts              # GET /api/swagger/openapi.json: serves the spec as JSON
│   ├── hello/
│   │   ├── route.ts                      # GET /hello: plain-text "Hello, World!"
│   │   └── [name]/
│   │       └── route.ts                  # GET /hello/:name: plain-text greeting with the name
│   └── sum/
│       └── [number1]/
│           └── [number2]/
│               └── route.ts              # GET /sum/:number1/:number2: adds the two numbers
├── models/                               # MODEL
│   ├── User.ts                           # User type, validation, UserModel CRUD on the users table (Prisma), and register (Week 10)
│   ├── Announcement.ts                   # Announcement type, validation, AnnouncementModel CRUD on the announcements table (Prisma)
│   ├── JobPosting.ts                     # JobPosting type, validation, JobPostingModel CRUD on job_postings (used by /api/users/:id/jobs)
│   ├── Session.ts                        # SessionModel: create, find by token hash and delete sessions rows (Week 10)
│   ├── PasswordReset.ts                  # PasswordResetModel: create, find by token hash, redeem in one transaction (Week 11)
│   └── Application.ts                    # Application type, validation, ApplicationModel CRUD on applications (used by the application endpoints)
├── controllers/                          # CONTROLLERS
│   ├── ApiAuthController.ts              # For /api/login, /api/logout and /api/me: JSON with 200, 204, 400 and 401 (Week 10)
│   ├── AuthController.ts                 # For the /login form, the Log out button and the header's current user (Week 10)
│   ├── GoogleAuthController.ts           # For /login/google and its callback: the cookies and the 303 redirects (Week 11)
│   ├── ApiUserController.ts              # For /api/users: calls UserModel and returns JSON with status codes
│   ├── ApiUserJobController.ts           # For /api/users/:id/jobs: a user's job postings (JobPostingModel), JSON with status codes
│   ├── ApiApplicationController.ts       # For /api/jobs/:id/applications and /api/users/:id/applications (409 for a repeat)
│   ├── UserController.ts                 # For the /users forms and the edit page: calls UserModel and returns { ok, data, error, field }
│   ├── ApiAnnouncementController.ts      # For /api/announcements: calls AnnouncementModel and returns JSON with status codes
│   ├── PasswordResetController.ts        # For /forgot-password and /reset-password (Week 11)
│   ├── ApiPasswordResetController.ts     # For POST /api/forgot-password and /api/reset-password: JSON 200, 400, 415 (Week 11)
│   ├── welcomeMail.ts                    # The welcome mail after register, sent after the answer (Week 11)
│   ├── AdminMailController.ts            # For /admin/mail: calls MailService, returns what the form shows (Week 11)
│   ├── ApiMailController.ts              # For POST /api/mail/test: calls MailService, JSON 200, 400, 415, 502, 503 (Week 11)
│   ├── AdminController.ts                # For /admin and /admin/users: counts, users with roles, change role, delete (Week 10)
│   ├── AnnouncementController.ts         # For /announcements: calls AnnouncementModel and returns { ok, data, error, field }
│   ├── HomeController.ts                 # For /: read-only counts and the newest announcements and job postings (Week 9)
│   └── UserDirectoryController.ts        # For /users and /users/:id: read-only; Week 11: the directory's search, filters, pages and email privacy
├── services/                             # SERVICES (Week 11): the app logic for one outside job
│   ├── MailService.ts                    # Checks input and settings, builds the mail, calls the provider, logs failures
│   ├── mailTemplates.ts                  # The look of every mail: plain text and HTML with inline BRAND.md colours
│   ├── PasswordResetService.ts           # Forgot and reset password: token, rules, the reset mail (Week 11)
│   └── GoogleAuthService.ts              # Login with Google: state, verified email, find, link or new user (Week 11)
├── providers/                            # PROVIDERS (Week 11): the only code that talks to an outside company
│   ├── MailProvider.ts                   # The interface every mail provider follows (send, missingSettings)
│   ├── MailtrapProvider.ts               # Mailtrap's Email Sandbox API (one HTTPS request)
│   └── GoogleAuthProvider.ts             # Google OAuth 2.0: the sign-in address and the code exchange (plain HTTPS, Week 11)
├── components/                           # VIEWS (React components)
│   ├── UserTable.tsx                     # The directory table: name (link), role, graduation year, company, job title, city, email or "Hidden", Edit, Delete
│   ├── DirectoryFilters.tsx              # The directory's GET filter form: name or company, role, year, city, sector, sort (Week 11)
│   ├── StatBars.tsx                      # A bar list for /admin/stats: label, CSS bar, number and percent as text (Week 11)
│   ├── Pagination.tsx                    # "Page 2 of 3" with Previous and Next, keeping the filters (Week 11)
│   ├── UserDetails.tsx                   # Profile header: initials avatar, name, alumni badge, email, school, graduation year, career info
│   ├── CareerFields.tsx                  # The career fields of the /me and edit forms: company, job title, city, sector (+ "Your sector" for Other), LinkedIn, bio (Week 11)
│   ├── UserForm.tsx                      # Create and edit form; shows errors under the right field (client component)
│   ├── LoginForm.tsx                     # The login form: email kept on an error, the generic error under the form (client component, Week 10)
│   ├── RegisterForm.tsx                  # The register form: every error under its field, graduation year only for Alumni (client component, Week 10); also the Google complete form (no passwords, email read-only, Cancel; Week 11)
│   ├── DeleteUserButton.tsx              # Delete button that asks "Delete <name>?" first (client component)
│   ├── StatusPage.tsx                    # The shared look of the 404 and 500 pages: large serif code, one line, buttons
│   ├── EmptyState.tsx                    # The one empty state: a dashed frame, one sentence, an optional button
│   ├── CountUp.tsx                       # The homepage numbers: count up once (client component; the final number works without JS)
│   ├── SiteHeader.tsx                    # The header: the "Alumnest" wordmark, the main bar and the account menu (layout and global-error)
│   ├── AccountMenu.tsx                   # The user's name as a dropdown (<details>): My profile, My applications (not for admins), Log out; Escape and outside click close it (Week 11)
│   ├── SiteFooter.tsx                    # The footer (layout and global-error)
│   ├── friendlyError.ts                  # Turns model messages into plain form messages ("fullName" is required. -> Full name is required.)
│   ├── JobPostingTable.tsx               # A user's job postings (title, company, city), or "No postings yet."
│   ├── GoogleLoginButton.tsx             # The "or" line and "Log in with Google" (or "isn't set up yet") on /login and /register (Week 11)
│   ├── PasswordResetForms.tsx            # The forgot-password and reset-password forms (client components, Week 11)
│   ├── MailTestForm.tsx                  # The /admin/mail form: errors under the fields, the result under the form (Week 11)
│   ├── AdminUserTable.tsx                # The /admin/users table: role dropdown with Save, Edit, Delete (Week 10)
│   ├── AnnouncementList.tsx              # Announcements as cards, newest first: date badge, title, 2-line preview, Read more, Edit, Delete
│   ├── AnnouncementDetails.tsx           # One announcement's date and full message; formats the createdAt date
│   ├── AnnouncementForm.tsx              # Create and edit form: labels above fields, errors under the right field (client component)
│   └── DeleteAnnouncementButton.tsx      # Reuses DeleteUserButton with the announcement title in the confirmation
├── lib/                                  # Helpers shared by the routes, controllers and models
│   ├── csv.ts                            # CSV (Week 11): RFC 4180 cells, the apostrophe against CSV injection, UTF-8 BOM
│   ├── directory.ts                      # Alumni directory (Week 11): reads the URL query (q, role, graduationYear, city, sector, sort, page), builds page links
│   ├── career.ts                         # Career info (Week 11): field names, the 14 sectors (with "Other"), the length limits and `sectorLabel` (no server imports)
│   ├── access.ts                         # THE access rules map (Week 10): one rule per page, form and endpoint, decide(), can(), safeNext()
│   ├── guard.ts                          # The access guard (Week 10): withAuth (API), guardPage (pages), guardForm (server actions)
│   ├── sessionCookie.ts                  # The session cookie's name, shared by lib/session.ts and proxy.ts (Week 10)
│   ├── notFound.ts                       # The one JSON 404 answer of the API: { "error": "Not found", "reason": "..." } (Week 7)
│   ├── parseBody.ts                      # Reads JSON, multipart/form-data and urlencoded bodies; turns age and ids into numbers
│   ├── prisma.ts                         # The one shared Prisma Client (pg adapter), reused across hot reloads
│   ├── redact.ts                         # Replaces bcrypt hashes (Week 10), the Mailtrap token and reset tokens (Week 11) with [redacted] in logs
│   ├── session.ts                        # createSession, getCurrentUser, destroySession: the session cookie and token (Week 10)
│   ├── site.ts                           # Behind the proxy (Week 12): APP_URL, secure cookies only for https, the client IP and the site's origin from X-Forwarded-*
│   └── withLogger.ts                     # Wraps every /api route handler: one log line per request, safe 500 answer, logs/error.log (Week 7); logServerError for handled failures (Week 11)
├── scripts/
│   ├── make-admin.mts                    # npm run make-admin -- <email>: makes a registered user an ADMIN (Week 10)
│   ├── start-tasks.mts                   # Container start (Week 12): prisma migrate deploy, SEED_DEMO (empty users table only), ADMIN_EMAIL
│   └── docker-start.sh                   # The image's CMD: start-tasks.mts, then exec node server.js
├── prisma/                               # Database structure (Prisma Migrate) and the development seed
│   ├── schema.prisma                     # The six tables (users, announcements, job_postings, applications, sessions, password_resets) and the Role enum, following ddd.md
│   ├── seed.mts                          # Development seed: fake users, announcements, job postings and applications
│   ├── factories/                        # One Faker factory per table (fixed seed, so every run is the same)
│   │   ├── userFactory.mts               # Fake users, with a role and the demo-only password hash
│   │   ├── announcementFactory.mts       # Fake announcements
│   │   ├── jobPostingFactory.mts         # Fake job postings (2 or 3 per user given)
│   │   └── applicationFactory.mts        # Fake applications (different user/posting pairs)
│   └── migrations/                       # SQL migrations created by npx prisma migrate dev
│       ├── 20261021215739_init/
│       │   └── migration.sql             # First migration: creates the users and announcements tables
│       ├── 20261021223924_add_job_postings_applications/
│       │   └── migration.sql             # Second migration: creates job_postings and applications with their foreign keys
│       ├── 20261125065612_add_user_roles_and_passwords/
│       │   └── migration.sql             # Third migration (Week 10): Role enum, users.role and users.passwordHash, optional age; fills in existing users
│       ├── 20261125071955_add_sessions/
│       │   └── migration.sql             # Fourth migration (Week 10): the sessions table, with its foreign key to users
│       ├── 20261202154135_add_password_resets/
│       │   └── migration.sql             # Fifth migration (Week 11): the password_resets table, with its foreign key to users
│       └── migration_lock.toml           # Records the database provider (postgresql); written by Prisma
├── proxy.ts                              # Runs before pages (Week 10): no session cookie on a protected page -> 303 to /login?next=...
├── prisma.config.ts                      # Prisma CLI settings: schema and migrations paths, DATABASE_URL from .env
├── eslint.config.mjs                     # ESLint setup (Next.js recommended rules + TypeScript rules)
├── next.config.ts                        # Next.js settings (output: "standalone"; experimental.authInterrupts for forbidden(), Week 10; /reset-password left out of the dev request log, Week 11)
├── tsconfig.json                         # TypeScript settings; "@/..." imports start at the project root
├── package.json                          # Project name, npm scripts and dependencies
├── package-lock.json                     # Exact installed versions of the dependencies
├── .gitignore                            # Keeps node_modules, .next, generated/, logs/, .env files and local Postman files out of Git
├── .github/workflows/ci.yml              # CI (Week 12): build the image, start it with PostgreSQL 17, wait for /api/health = 200
├── render.yaml                           # Render Blueprint (Week 12): web service alumnest + free PostgreSQL 17, no secret values
├── Dockerfile                            # Production image (Week 12): deps, build, start tools, small runner (node:24-alpine, non-root, HEALTHCHECK)
├── docker-compose.yml                    # Services: web (the app) and db (PostgreSQL 17 with the postgres_data volume)
├── .dockerignore                         # Keeps .env files, .git, node_modules, logs, docs and screenshots out of the image
├── .env.example                          # Example settings (database, and the mail names with placeholders, Week 11); copy to .env (never commit .env)
├── AGENTS.md                             # Notes for AI coding tools about this Next.js version (written by next dev)
├── CLAUDE.md                             # Points to AGENTS.md
├── ddd.md                                # Data design: data dictionary, types, validation, ER diagram, planned database
├── BRAND.md                              # Brand kit (Week 9, "bright editorial" since Week 11): name, colours with contrast, type, shape, voice, wordmark, motion
├── DESIGN.md                             # Design rules (Week 9, updated Week 11): references, CSS variables and page rules, based on BRAND.md
├── docs/
│   └── design/                           # Screenshots of the site's design (1440 px wide, plus two at 390 px)
│       ├── before-users.png              # /users before the Week 9 design change (history)
│       ├── before-user.png               # /users/1 before the Week 9 design change (history)
│       ├── after-home.png                # The homepage: centred hero, feature sections, questions (Week 11 look)
│       ├── after-home-phone.png          # The homepage at phone width (390 px)
│       ├── after-announcements.png       # /announcements
│       ├── after-announcement.png        # /announcements/:id
│       ├── after-users.png               # /users (top of the table)
│       ├── after-users-phone.png         # /users at phone width, with the wrapped header
│       ├── after-user.png                # /users/1
│       ├── after-login.png               # /login with "Log in with Google"
│       ├── after-register.png            # /register
│       ├── after-jobs.png                # /jobs
│       ├── after-admin.png               # /admin, the dashboard
│       ├── after-admin-users.png         # /admin/users (top of the table)
│       ├── after-admin-stats.png         # /admin/stats (Week 11)
│       ├── after-me.png                  # /me: role badge and Log out (Week 11)
│       ├── after-header-menu.png         # the header with the account menu open (Week 11)
│       ├── after-header-menu-phone.png   # the same at phone width
│       ├── after-404.png                 # The 404 page, /banana
│       └── after-500.png                 # The 500 page, /users with the database unreachable
└── README.md                             # This file
```

Added since the tree above was written: the pages `app/jobs`, `app/me`, `app/me/applications`, `app/admin/announcements`, `app/admin/jobs` (and `[id]/edit`) and `app/admin/applications`; the routes `app/api/users/[id]/role` and `app/api/jobs/[id]`; `lib/navigation.ts`, `lib/rateLimit.ts`, `lib/nullChar.ts`; `controllers/JobsController.ts` and `MeController.ts`; `components/NavLinks.tsx`, `AdminNotices.tsx`, `JobPostingForm.tsx`, `MeForms.tsx`; `models/PasswordReset.ts`; `.dockerignore` and `docs/DEPLOYMENT.md`.

**All migrations**, in order (`prisma/migrations/`):

1. `20261021215739_init` (users, announcements)
2. `20261021223924_add_job_postings_applications`
3. `20261125065612_add_user_roles_and_passwords`
4. `20261125071955_add_sessions`
5. `20261202154135_add_password_resets`
6. `20261202180701_add_google_login`
7. `20261208120000_add_career_info`
8. `20261208140000_add_sector_other`
9. `20261208160000_full_name_turkish_collation`

Folders that exist on a developer's machine but are **not** committed: `node_modules/` (installed packages), `.next/` (build output), `postman/` (local Postman files), `generated/` (the Prisma Client, made by `npx prisma generate`) and `logs/` (`error.log`, written by the app when an unexpected error happens). The `.env` file is not committed either: it holds the real local settings, and only the template `.env.example` is in Git.

### 🏗️ MVC Architecture

The app follows **MVC (Model–View–Controller)**. Each part has one job:

| Part | Job in this app | Where |
| --- | --- | --- |
| **Model** | Holds the users, checks the data is valid, and does create, read, update and delete. It has no HTTP or React code. | `models/User.ts` (`UserModel`) |
| **View** | Shows data on the screen. The components only display what they are given and never touch the model. | `components/` |
| **Controller** | Sits in the middle: takes the request, calls the model, and decides what to send back. | `controllers/` |

In Next.js the `app/` folder is the router: where a file is decides its URL. The route and page files are kept thin, so they only pass the request to a controller. The small routes with no data (`/api/health`, `/api/swagger`, `/hello`, `/sum`) answer directly. Every handler under `app/api/` is wrapped with `withLogger` (Week 7), which logs the request and turns an unexpected error into a safe `500` (see Logging and Error Handling).

Users have **three controllers** for the **same model**, because the clients need different answers:

- **`ApiUserController`** is for programs (curl, Postman, Swagger). It returns JSON with HTTP status codes (`200`, `201`, `204`, `400`, `404`, `409`, `415`); an unexpected error becomes `500` in `withLogger`. It also answers `POST /api/register` (Week 10).
- **`UserController`** is for the web forms (create, edit, delete, and register since Week 10) and the edit page. It returns a result object `{ ok, data, error, field }` (register adds `errors`, every invalid field), and the page decides which view to show. Register on the page and on the API call the same model function, `UserModel.register`.
- **`UserDirectoryController`** (Week 9) only reads: the `/users` directory (Week 11: search, filters, pages) and the `/users/:id` profile, with the alumni status; it leaves the email out unless the viewer may see it. `HomeController` does the same for the homepage numbers and latest items.

All of them reach the data only through `UserModel`, which stores it in PostgreSQL. Moving from memory to the database changed only the model files, plus `await` in the controllers, pages and server actions that call them.

#### Example: how a request travels through MVC

`POST /api/users` with a JSON body:

1. **Route** (`app/api/users/route.ts`) receives the request and passes it to the controller. The handler is wrapped with `withLogger`.
2. **Controller** (`ApiUserController.create`) reads the body with `parseBody` and calls the model.
3. **Model** (`UserModel.create`) validates the data, saves the user and returns it.
4. **Response:** the controller sends `201 Created` with the new user, `400` with the field name if validation fails, or `409` if the email is already used.
5. **Log:** `withLogger` writes one line such as `10:20:30 POST /api/users 201 18 ms` to the terminal. If anything on the way throws (for example the database is down), it answers `500` `{ "error": "Internal server error" }` instead and writes the error to `logs/error.log`.

The `/users` web form follows the same path, except a server action (`createUserAction`) and `UserController` replace the route and `ApiUserController`, and the result is shown by `UserForm` and `UserTable`.

#### Announcements use the same pattern

Announcements (`title`, `content`, optional `author`, and a `createdAt` date set by the server) are built exactly like users, with one model and two controllers:

| Part | Users | Announcements |
| --- | --- | --- |
| Model | `models/User.ts` (`UserModel`) | `models/Announcement.ts` (`AnnouncementModel`) |
| API controller | `ApiUserController` | `ApiAnnouncementController` |
| Web controller | `UserController` (forms, edit page), `UserDirectoryController` (list, profile; read-only) | `AnnouncementController` |
| Server actions | `app/users/actions.ts` | `app/announcements/actions.ts` |
| Views | `UserTable`, `UserDetails`, `UserForm`, `DeleteUserButton`, `JobPostingTable` | `AnnouncementList`, `AnnouncementDetails`, `AnnouncementForm`, `DeleteAnnouncementButton` |

Both models have the same CRUD functions (`getAll`, `getById`, `create`, `update`, `replace`, `remove`) and throw the same `ValidationError`, so the controllers handle errors the same way. Week 9 added read-only functions for the pages: `count` (users, announcements, job postings), `getLatest` (announcements, job postings), and `getAllWithStatus` and `getProfile` (users with their alumni status).

### 🧱 Layers (Week 11)

Work that needs an outside company (for example sending mail) goes through three layers:

| Layer | Job | Where |
| --- | --- | --- |
| **Controller** | Handles the request: reads the input, calls the service, and decides the answer (JSON or a page result). It knows nothing about the outside company. | `controllers/` |
| **Service** | Holds the app logic for one outside job, for example "send the welcome mail": which mail, to whom, with which text. It calls a provider and never talks to the outside company itself. | `services/` |
| **Provider** | The **only** code that talks to the outside company (its API or SDK, its settings from `.env`). It offers a small, plain function such as `send({ to, subject, text })`. | `providers/` |

```
Request
   │
   ▼
Controller ──► Model ──► PostgreSQL        (data, as today)
   │
   └────────► Service ──► Provider ──► Outside company (Mailtrap)
```

**Switching provider changes only the provider file.** Every provider follows one interface (`providers/MailProvider.ts`: `send()` and `missingSettings()`), so moving from Mailtrap to another mail company means writing a new file in `providers/` and changing the one line in `services/MailService.ts` that picks it; no controller and no other service code changes.

**Built (Week 11) for mail:** `/admin/mail` → `app/admin/mail/actions.ts` → `AdminMailController` → `MailService` → `MailtrapProvider`, and `POST /api/mail/test` → `ApiMailController` → the same `MailService`. No controller imports a provider.

**How it fits with MVC.** The existing controller → model flow stays as it is: models are still the only code that touches the database. The service layer sits next to the models, not in front of them: a controller calls a model for data and a service for an outside job. A service may get what it needs (for example the user's name and email) from the controller, and it never uses the Prisma Client.

---

### 🌐 Outside services (Week 11)

| Service | Company | Used for | Code | Settings in `.env` (names only) |
| --- | --- | --- | --- | --- |
| Mailing | Mailtrap (Email Sandbox API) | **Built:** a test mail an admin sends from `/admin/mail` or `POST /api/mail/test`; a welcome mail after register; the reset-password mail (Week 11) | `services/MailService.ts`, `services/mailTemplates.ts` (the mail logic and look) and `providers/MailtrapProvider.ts` (the Mailtrap code) | `MAILTRAP_API_TOKEN`, `MAILTRAP_INBOX_ID`, `MAIL_FROM`, `APP_URL` |
| Login with Google | Google (OAuth 2.0, authorization-code flow) | **Built:** "Log in with Google" on `/login` and `/register`; logs in a linked account, links an account with the same verified email, or lets a new person complete their profile on `/login/google/complete`. See Login with Google below and ddd.md | `services/GoogleAuthService.ts` (the rules) and `providers/GoogleAuthProvider.ts` (the Google code, plain HTTPS) | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APP_URL` |

- The values go only in `.env`, which is never committed; `.env.example` has the same names with placeholders.
- **The app starts and runs without them.** They are read only when a mail is sent. `/admin/mail` then shows a notice naming the missing settings (names only), sending answers "Mail isn't set up yet.", and the API answers `503` with the missing names.
- **Failures:** if Mailtrap refuses the mail or can't be reached (10 s timeout), the page says "The mail could not be sent. Try again later." and the API answers `502`. The details (Mailtrap's status and error text) go to the terminal and `logs/error.log`. The API token is never shown, returned or logged (`lib/redact.ts` also replaces it with `[redacted]`).
- **Mail look:** each mail has a plain-text part and a small HTML part with inline styles in the BRAND.md colours (email clients ignore stylesheets): the navy "Alumnest" wordmark on the `#F9F8F6` page colour, a white card with a thin border, radius 12 and a blue accent top bar, a navy pill button for a link, and a footer link to `APP_URL`.

### 🧭 All Routes

#### Web pages

| URL | Method | What it shows or does |
| --- | --- | --- |
| `/` | GET | Home page: a hero band, the number of users, announcements and job postings (read from the database), the 3 newest announcements and job postings, and a "Coming soon" line. If the database can't be reached, it still shows, with a short message instead of the numbers |
| `/about` | GET | About Alumnest: why it exists, what you can do today, what comes next |
| `/register` | GET | "Create an account" (Week 10): full name, email, password, confirm password, Alumni or Student, graduation year (shown only for Alumni) and an optional school |
| `/register` | POST (form) | Register. On success, the new user is logged in (Week 10), gets a welcome mail (Week 11; a failed mail never stops registration) and gets a `303` redirect to their page `/users/:id`. On an error, the same form again with what was typed (except the passwords) and each error under its field, in `--color-danger`; a taken email shows "An account with this email already exists." |
| `/login` | GET | "Log in" (Week 10): email and password, a "Forgot your password?" link (Week 11) and a link to `/register` |
| `/login/google` | GET | Week 11: "Log in with Google". Sets a state cookie and answers `303` to Google's sign-in page; without the Google settings, `303` to `/login` with "Login with Google isn't set up yet." |
| `/login/google/callback` | GET | Week 11: Google sends the browser back here. A wrong or missing state is refused (`303` to `/login` with a message). Otherwise logs in (`303` to `next` or `/`) or sends a new person to `/login/google/complete` |
| `/login/google/complete` | GET, POST (form) | Week 11: "Complete your profile" for a new Google user: full name (Google's name to start), Alumni or Student, graduation year (Alumni only), school (optional), the Google email read-only; the register rules, errors under their fields. Create account: the account (no password), a session and a welcome mail, then `next` or home. Cancel, or no valid cookie (15 minutes): back to `/login` with a message |
| `/forgot-password` | GET, POST (form) | "Forgot your password?" (Week 11): one email field. Sending it always shows "If this email has an account, we sent a link.", for a known and an unknown email alike; only a known one gets the mail |
| `/reset-password?token=...` | GET, POST (form) | "Choose a new password" (Week 11), opened from the mail: new password (at least 8 characters) and confirm. A wrong, expired (after 1 hour) or used link shows why, with "Ask for a new link". On success: "Your password was changed. Every device was logged out." and a Log in button |
| `/login` | POST (form) | Log in. On success, the session cookie and a `303` redirect to the home page. On a failure, the same form with the email kept (never the password) and "Email or password is wrong." in `--color-danger`, or "Email is required." / "Password is required." under the missing field |
| Any page | POST (form) | "Log out" (only when logged in; in the header's account menu, and a button on `/me` since Week 11): deletes the session, clears the cookie and redirects (`303`) to the home page. Logged out, the header shows "Log in" and "Register"; logged in, the user's name as a menu button |
| `/users` | GET | The Alumni Directory (Week 11): a filter form (admins also get Download CSV) (`q`, `role`, `graduationYear`, `city`, `sector`, `sort`, `page` in the URL), the count ("13 users found"), Clear filters, a table (name, role, graduation year, company, job title, city, email or "Hidden"), Previous/Next, an empty state ("No one matches these filters."), and the "Add a user" form for admins |
| `/users` | POST (form) | Add a user, or delete one from a table row |
| `/users/:id` | GET | The user's profile (initials avatar, name, email, school, graduation year; Week 11: current company, job title, city, sector (the typed one for Other), a LinkedIn link and the bio) with Edit and Delete, and a table of their job postings ("No postings yet." if none) |
| `/users/:id` | POST (form) | Delete the user |
| `/users/:id/edit` | GET | Edit form filled with the user's data |
| `/users/:id/edit` | POST (form) | Save changes (only the filled-in fields change; an emptied career field is cleared, Week 11) |
| `/admin` | GET | Admin only (Week 10): the dashboard: users by role (admins, alumni, students), the number of announcements, job postings and applications, and the sections (Users, Announcements, Job postings, Applications, Statistics, Mail) |
| `/admin/users` | GET, POST (forms) | Admin only (Week 10): every user with name, email, role, alumni and graduation year; a role dropdown with Save, Edit (`/users/:id/edit`) and Delete. A safety rule that blocks a change is shown at the top in plain words, for example "You can't delete your own admin account." |
| `/jobs` | GET, POST (form) | Every job posting, newest first; students and alumni can Apply (admins see no Apply button) |
| `/me` | GET, POST (forms) | Your profile: edit your details and career info, change your password, log out |
| `/me/applications` | GET, POST (form) | Students and alumni: your applications, with Withdraw |
| `/admin/announcements` | GET, POST (forms) | Admin only: create, edit, delete announcements |
| `/admin/jobs`, `/admin/jobs/:id/edit` | GET, POST (forms) | Admin only: every posting with its owner; create, edit, delete |
| `/admin/applications` | GET, POST (forms) | Admin only: change an application's status or delete it |
| `/admin/mail` | GET, POST (form) | Admin only (Week 11): a test mail form (recipient, the admin's own email by default; subject; message). The result is shown under the form: "Test mail sent to … Open your Mailtrap sandbox to read it.", or a short reason. A notice at the top names any missing mail setting |
| `/admin/stats` | GET | Admin only (Week 11): totals, the employed share, alumni per graduation year and per sector, top 10 cities and companies, as CSS bars with the numbers as text |
| `/announcements` | GET | A count line ("5 announcements."), the announcements as cards, newest first (date, title, 2-line preview, Read more), and the "Post an announcement" form; "No announcements yet. Post the first one." when there are none |
| `/announcements` | POST (form) | Post an announcement, or delete one from its card |
| `/announcements/:id` | GET | One announcement: title, date and full message, a link back to the list, and Edit and Delete buttons |
| `/announcements/:id` | POST (form) | Delete the announcement |
| `/announcements/:id/edit` | GET | Edit form filled with the announcement's data |
| `/announcements/:id/edit` | POST (form) | Save changes (only the filled-in fields change) |
| Any other URL, for example `/banana` | GET | The 404 page: "404", "There is no page at this address." and a button back to the home page, with status `404` |

The `POST` rows are form submissions handled by server actions. An unknown or invalid id (`/users/9999`, `/users/abc`, also on the `/edit` pages and for announcements) and any unknown page URL (`/banana`) show the 404 page (`app/not-found.tsx`) with a `404` status and a button back to the home page. If a page fails on the server (for example the database is down), the 500 page (`app/error.tsx`) is shown instead, with status `500`. The JSON API keeps its own JSON 404 and 500.

#### JSON API

| Method | URL | Request body | Success | Errors |
| --- | --- | --- | --- | --- |
| GET | `/api/users/export.csv` | The same query as `GET /api/users` (`page` ignored); admin only (Week 11) | `200` CSV file (every matching user) | `400`, `401`, `403` |
| GET | `/api/users` | Query (all optional): `q`, `role`, `graduationYear`, `city`, `sector`, `sort` (`name` or `year`), `page` (Week 11) | `200` `{ users, total, page, pageSize, pageCount }` (was an array before Week 11; email only for an admin or yourself) | `400` (a wrong parameter) |
| POST | `/api/users` | `fullName`, `email`, `age` (required), `school` (optional) | `201` new user | `400` invalid data, `409` email already used, `415` unsupported Content-Type |
| GET | `/api/users/:id` | — | `200` user, with their job postings in a `jobs` array (`[]` if none) | `404` not found |
| PUT | `/api/users/:id` | `fullName`, `email`, `age`, `school` (all required); optional career fields `currentCompany`, `jobTitle`, `city`, `sector`, `sectorOther`, `linkedinUrl`, `bio` (Week 11; one left out is cleared; `sectorOther` is required for sector `Other` and cleared otherwise) | `200` updated user | `400`, `404`, `409`, `415` |
| PATCH | `/api/users/:id` | Any of `fullName`, `email`, `age`, `school` and the career fields (at least one; `null` or `""` clears a career field) | `200` updated user | `400`, `404`, `409`, `415` |
| DELETE | `/api/users/:id` | — | `204` no body | `404` not found, `409` a safety rule: an admin can't delete their own account, and the last admin can't be deleted (Week 10) |
| PATCH | `/api/users/:id/role` (Week 10, admin only) | `role`: `ADMIN`, `ALUMNI` or `STUDENT` | `200` the user with the new role (never a hash) | `400` missing or unknown role, `401`, `403`, `404`, `409` the last admin can't be demoted, `415` |
| POST | `/api/register` (Week 10) | `fullName`, `email`, `password` (at least 8 characters), `confirmPassword` (the same), `role` (`ALUMNI` or `STUDENT`), `graduationYear` (required for `ALUMNI`, 1950 to the current year; not allowed for `STUDENT`), `school` (optional) | `201` the new user with `role`, `isAlumni` and `graduationYear`, never the password or its hash; a welcome mail is sent after the answer (Week 11) | `400` the first invalid field (`role: "ADMIN"` too), `409` email already used, `415` unsupported Content-Type |
| POST | `/api/login` (Week 10) | `email`, `password` (both required) | `200` the user (as for register, never a hash) and a `Set-Cookie` with `homecoming_session` (`HttpOnly`, `SameSite=Lax`, `Path=/`, 7 days; `Secure` when `APP_URL` starts with `https://`) | `400` a field is missing (`field`), `401` `{ "error": "Email or password is wrong." }` for an unknown email or a wrong password, `415` |
| POST | `/api/forgot-password` (Week 11) | `email` (required, valid format) | `200` `{ "message": "If this email has an account, we sent a link." }`, always the same, whether or not the account exists | `400` email missing or malformed (`field`), `415` |
| POST | `/api/reset-password` (Week 11) | `token` (from the mail), `password` (at least 8 characters), `confirmPassword` (the same) | `200` `{ "message": "Your password was changed. Log in with your new password." }`; every session of the user is deleted | `400` `"This reset link isn't valid."`, `"…has expired."` or `"…was already used."` (`field: "token"`), or a password rule; `415` |
| POST | `/api/logout` (Week 10) | — (the cookie) | `204`, the session row deleted and the cookie cleared; also `204` when not logged in | — |
| GET | `/api/me` (Week 10) | — (the cookie) | `200` the logged-in user | `401` `{ "error": "Not logged in." }` without a cookie, or for an unknown or expired session (an expired one is deleted and its cookie cleared) |
| GET | `/api/users/:id/jobs` | — | `200` array of that user's job postings | `404` user not found |
| POST | `/api/users/:id/jobs` | `title` (required, at most 120 characters), `company` (required), `city`, `description` (optional); the user comes from the URL, and a `userId` in the body is ignored | `201` new job posting (with `userId`) | `400` invalid data, `404` user not found, `415` unsupported Content-Type |
| GET | `/api/users/:id/applications` | — | `200` the postings the user applied to, each with `jobPosting` (`id`, `title`, `company`) | `404` user not found |
| POST | `/api/jobs/:id/applications` | None: the body isn't read (Week 10). The applicant is always the logged-in user and the status is always `applied`; a `userId` or `status` sent is ignored. The posting comes from the URL | `201` new application | `401` not logged in, `404` posting not found, `409` this user already applied to this posting |
| PATCH | `/api/applications/:id` (Week 10) | `status` (required, not empty); a `userId` or `jobPostingId` is ignored. Only the owner of the posting or an admin, never the applicant | `200` updated application | `400` missing or empty `status`, `401`, `403`, `404` application not found, `415` |
| PATCH | `/api/jobs/:id` (admin only) | Any of the posting fields | `200` updated posting | `400`, `401`, `403`, `404`, `415` |
| DELETE | `/api/jobs/:id` (admin only) | — | `204` | `401`, `403`, `404` |
| DELETE | `/api/applications/:id` (admin only) | — | `204` | `401`, `403`, `404` |
| GET | `/api/jobs/:id/applications` | — | `200` the applications to the posting, each with `user` (`id`, `fullName`) | `404` posting not found |
| POST | `/api/mail/test` (Week 11, admin only) | `to` (a valid email), `subject` (at most 150 characters), `message` (at most 5000 characters), all required | `200` `{ "sent": true, "to": "...", "messageIds": [...] }` | `400` a field breaks a rule (`field`), `401`, `403`, `415`, `502` Mailtrap refused or can't be reached, `503` `{ "error": "Mail isn't set up yet.", "missing": [...] }` (names only) |
| GET | `/api/announcements` | — | `200` array of announcements | — |
| POST | `/api/announcements` | `title`, `content` (required), `author` (optional) | `201` new announcement | `400` invalid data, `415` unsupported Content-Type |
| GET | `/api/announcements/:id` | — | `200` announcement | `404` not found |
| PUT | `/api/announcements/:id` | `title`, `content` (required), `author` (optional; removed if not sent) | `200` updated announcement | `400`, `404`, `415` |
| PATCH | `/api/announcements/:id` | Any of `title`, `content`, `author` (at least one) | `200` updated announcement | `400`, `404`, `415` |
| DELETE | `/api/announcements/:id` | — | `204` no body | `404` not found |
| Any | Any other path under `/api` (Week 7) | — | — | `404` `{ "error": "Not found", "reason": "No route GET /api/..." }` |

Any of these can also answer `500` `{ "error": "Internal server error" }` if something unexpected fails (see Error responses below).

An announcement's `createdAt` is always set by the server, and a `createdAt` sent in the body is ignored.

**Passwords (Week 10).** Only a bcrypt hash of a password is stored (`users.passwordHash`). No endpoint or page ever returns it, and the `/api/users` answers are exactly the same as before. Users created through `/api/users` or the `/users` form get the role `STUDENT` and the hash of a random password nobody knows. Users who registered have no `age`, so the API leaves that key out for them.

POST, PUT and PATCH accept `application/json`, `multipart/form-data` and `application/x-www-form-urlencoded`. An `id` sent in the body is always ignored: new ids are generated, and other ids come from the URL.

**Job posting rules (Week 7):** `title` is required and at most 120 characters after trimming, `company` is required, and `city` and `description` are optional (if sent, they must not be empty). A 121-character title gives `400` `{ "error": "\"title\" must be at most 120 characters.", "field": "title" }`. The limit is checked by the app only; the database column has no length limit. See [ddd.md](ddd.md).

#### Error responses

| Status | When | Body |
| --- | --- | --- |
| `400` | Invalid data, or the body can't be read | `{ "error": "...", "field": "..." }` (`field` only when one field is to blame) |
| `404` | Unknown id, or unknown path under `/api` (Week 7) | Always `{ "error": "Not found", "reason": "..." }`, for example `"User 9999 does not exist"`, `"Job posting 9999 does not exist"` or `"No route GET /api/banana"` |
| `409` | The email is already used (also on register), or the user already applied to this posting | `{ "error": "...", "field": "email" }` or `{ "error": "...", "field": "jobPostingId" }` |
| `415` | Unsupported `Content-Type` on POST, PUT or PATCH | `{ "error": "Unsupported Content-Type ..." }` |
| `500` | Any unexpected error, for example the database is down (Week 7) | Always `{ "error": "Internal server error" }`: no stack trace and no internal message |

The `404` body is built once in `lib/notFound.ts`, and the `500` answer once in `lib/withLogger.ts`, so every controller and route answers the same way. A method that an existing route doesn't have (for example `DELETE /api/users`) gets Next.js's own `405` with an empty body; it is not logged.

**Duplicate emails give `409 Conflict`.** Emails are trimmed and stored in lowercase, and the database's unique index on `email` rejects a second user with the same email. The API then answers `409` with `{ "error": "\"email\" is already used by another user.", "field": "email" }`, and the `/users` forms show the same message under the email field.

#### Other routes

| URL | Method | What it returns |
| --- | --- | --- |
| `/api/health` | GET | `{ "status": "ok" }` (`200`) after a simple database check, or `{ "status": "error", ... }` (`503`) when the database doesn't answer. Public, no data, not rate limited; Docker's and Coolify's health check |
| `/api/swagger` | GET | Swagger UI page |
| `/api/swagger/openapi.json` | GET | The OpenAPI spec as JSON |
| `/hello` | GET | `Hello, World!` (plain text) |
| `/hello/:name` | GET | `Hello, <Name>!` (plain text) |
| `/sum/:number1/:number2` | GET | The sum as plain text, for example `/sum/2/3` → `5`; `400` if either one isn't a number |

### 📚 API Documentation

With the app running (`npm run dev`), open the Swagger UI:

**http://localhost:3000/api/swagger**

The raw OpenAPI spec is at http://localhost:3000/api/swagger/openapi.json. Swagger UI is loaded from the unpkg CDN, so the page needs an internet connection.

Swagger groups the routes into tags:

- **Users:** the JSON API. Each operation shows its request body (as JSON or form-data), its response codes and examples. Use **Try it out** to send real requests from the browser.
- **Register:** `POST /api/register` (Week 10), with an example for every `400` rule and the `409`.
- **Login:** `POST /api/login`, `POST /api/logout` and `GET /api/me` (Week 10), and `POST /api/forgot-password` and `POST /api/reset-password` (Week 11). Try it out uses the browser's cookie, so after `POST /api/login` the other two work as that user.
- **Admin (views):** the admin panel pages `/admin` and `/admin/users` (Week 10). The role change itself is `PATCH /api/users/{id}/role` under Users.
- **Job postings:** a user's job postings, `GET` and `POST /api/users/{id}/jobs`. The user comes from the URL.
- **Applications:** `POST` and `GET /api/jobs/{id}/applications` (apply, and list the applicants with their names) and `GET /api/users/{id}/applications` (the postings a user applied to).
- **Users (views):** the `/users` HTML pages and their forms, and the `/register` page. The form submissions are server actions, so they are documented but can't be sent with Try it out.
- **Announcements:** the announcements JSON API, documented the same way as Users.
- **Announcements (views):** the `/announcements` HTML pages and their forms.
- **Mail:** `POST /api/mail/test` (Week 11), with the `200`, `400`, `502` and `503` answers. `/admin/mail` is under Admin (views).
- **Health:** `/api/health`.
- **Examples:** `/hello`, `/hello/{name}` and `/sum/{number1}/{number2}`.

Every `/api` operation in Swagger also lists the shared `500` response, and its `404` examples use the `{ "error": "Not found", "reason": "..." }` shape (Week 7).

### 🛡️ Logging and Error Handling (Week 7)

Next.js has no `app.use()`, and `proxy.ts` runs before a route, so it never sees the final status code. Instead, every handler under `app/api/` is wrapped once with `withLogger` from `lib/withLogger.ts`, for example `export const GET = withLogger(handler)`. The controllers don't log or catch unexpected errors themselves.

**Request log.** Every `/api` request writes one line to the terminal where `npm run dev` runs (inside Docker: `docker compose logs web`):

```
10:20:30 POST /api/users 201 18 ms
```

That is the time, method, path, status code and duration. Request bodies are never logged. Prisma's error messages print a failed query's arguments, so bcrypt password hashes are replaced with `[redacted]` before an error reaches the terminal or `logs/error.log` (Week 10, `lib/redact.ts`). Error answers (`400`, `404`, `409`, `415`, `500`) are logged too. The web pages, `/hello` and `/sum` are not wrapped, so they are not logged.

**404 Guardian.** Every `404` of the API has the same body, built by `lib/notFound.ts`: `{ "error": "Not found", "reason": "User 9999 does not exist" }`. The controllers use it for unknown ids. The catch-all route `app/api/[[...slug]]/route.ts` answers any unknown path under `/api`, for every method: `GET /api/banana` → `{ "error": "Not found", "reason": "No route GET /api/banana" }`. Next.js always prefers a more specific route, so the catch-all never hides a real one.

**5xx Guardian.** If a handler throws (for example the database is down), `withLogger` answers `500` with `{ "error": "Internal server error" }` and nothing else: no stack trace and no internal message. The full error and stack trace go only to the terminal and to `logs/error.log`. The log line shows `500`, and the server keeps running; when the database is back, the next request works again without a restart. Known errors (`400`, `404`, `409`, `415`) are still answered by the controllers.

**Error log file.** Each unexpected error is also appended to `logs/error.log` as one entry: timestamp (UTC), method, route, message and stack trace. The `logs/` folder is created automatically, and it is git-ignored. If the file can't be written, the terminal shows `could not write .../logs/error.log`, and the client still gets its `500`. Example entry, with the database stopped:

```
=== 2026-11-18T19:54:14.467Z GET /api/users
Message: Invalid `prisma.user.findMany()` invocation:
Stack:
Error [PrismaClientKnownRequestError]: ...
    at async Object.getAll (models/User.ts:179:18)
    at async getAll (controllers/ApiUserController.ts:27:28)
    ...
{ code: 'ECONNREFUSED', meta: { modelName: 'User' }, clientVersion: '7.10.0' }
```

**404 page (website).** `app/not-found.tsx` is the one 404 page of the website, shown inside the normal header and footer: a large serif "404", "There is no page at this address." and a "Back to the home page" button (Week 9 design). Next.js shows it for any unknown page URL (`/banana`) and whenever a page calls `notFound()`, which the `/users/:id` and `/announcements/:id` pages (and their `/edit` pages) do for an unknown or invalid id (`/users/9999`, `/users/abc`). The status is `404`. The API never shows this page; it keeps its JSON 404.

**500 page (website, Week 9).** `app/error.tsx` is shown inside the header and footer when a page fails on the server, for example `/users` while the database is stopped: a large serif "500", "Something went wrong on our side.", a "Try again" button and a link home. The status is `500`. It never shows the error message, a digest or a stack trace; the full error is only in the server's terminal. "Try again" calls Next.js's `retry()`, which fetches the page again, so it works as soon as the database is back. `app/global-error.tsx` is the same page for the rare case where the root layout itself fails. The pages share `components/StatusPage.tsx`. In development (`npm run dev`), Next.js shows its own error overlay with the stack instead; the 500 page is what visitors see in production.

### Authentication and Authorization

#### Overview

Every user has one role, stored in `users.role`:

| Role | Who | May do |
| --- | --- | --- |
| `ADMIN` | Department staff | Everything below, plus the admin panel: manage users and their roles, announcements, job postings and applications |
| `ALUMNI` | Graduates | Use the directory (`/users`), browse and apply to jobs, edit their own profile and password, see and withdraw their own applications |
| `STUDENT` | Current students | The same as `ALUMNI` (the two roles have the same rights today; `isAlumni` says whether someone graduated) |

**Login says who you are; the access rules say what you may do.** Login turns an email and password into a session; every page, form and endpoint then checks one rule from `lib/access.ts` against that session's user.

#### Register and login

| | Page | API |
| --- | --- | --- |
| Register | `/register` (Alumni or Student only; `ADMIN` can't be chosen). You are logged in straight away | `POST /api/register` |
| Log in | `/login` (back to `?next=<path>` afterwards, relative paths only) | `POST /api/login` |
| Log out | "Log out" in the header's account menu, or the button on `/me` (a POST form) | `POST /api/logout` |
| Who am I | The header shows your name and role | `GET /api/me` |
| Forgot password (Week 11) | `/forgot-password` ("Forgot your password?" on `/login`) | `POST /api/forgot-password` |
| Reset password (Week 11) | `/reset-password?token=...` (the link in the mail) | `POST /api/reset-password` |
| Log in with Google (Week 11) | "Log in with Google" on `/login` (`/login/google`) | — (a browser flow only) |

- **Passwords:** only a bcrypt hash (`bcryptjs`, cost 10) is stored in `users.passwordHash`, never the password. The hash is never returned, shown or logged. An unknown email and a wrong password get the same answer: "Email or password is wrong."
- **Sessions:** login makes a random token (32 bytes) and sends it in the `homecoming_session` cookie (`httpOnly`, `SameSite=Lax`, `Secure` when `APP_URL` starts with `https://`). The `sessions` table keeps only the token's SHA-256 hash. A session lasts **7 days**. Logging out deletes its row and clears the cookie; an expired session is rejected and deleted. Changing your password on `/me` deletes your other sessions and keeps the current one.

#### Password reset (Week 11)

- **Forgot password:** `/forgot-password` or `POST /api/forgot-password` always answers "If this email has an account, we sent a link.", so nobody can find out which emails have an account. Only when the account exists is a token made and a mail sent with `<APP_URL>/reset-password?token=...`; this runs after the answer, so the timing doesn't tell either.
- **Token:** 32 random bytes; only its SHA-256 hash is stored (`password_resets.tokenHash`); valid **1 hour**; **single use** (`usedAt`, set in one transaction).
- **Reset:** a new password of at least 8 characters, confirmed. The new bcrypt hash is stored, the token is marked used (and any other open token of the user), and **all** of the user's sessions are deleted. A wrong, expired or used token gets its own clear message.
- **Never logged or returned:** the token, its hash and the passwords. `/reset-password` is left out of Next's development request log, and `lib/redact.ts` replaces `token=...` in any log line.
- **Without mail settings** nothing breaks: the answer is the same, and the failure is only logged. To test without Mailtrap, see the reset rows with `docker compose exec db psql -U alumni -d alumni -c 'SELECT id, "userId", "expiresAt", "usedAt" FROM password_resets;'` (the token itself is only in the mail).

#### Login with Google (Week 11)

- **Flow:** "Log in with Google" on `/login` or `/register` opens `/login/google`, which makes a random state, keeps it (and a safe `next`) in `httpOnly` cookies (10 minutes) and sends the browser to Google. Google comes back to `/login/google/callback?code=...&state=...`; the state must equal the cookie (else refused, nobody is logged in), then the code is exchanged for Google's ID token (`sub`, `email`, `email_verified`, `name`).
- **Accounts:** an account already linked to this Google id is logged in (the normal 7-day session). Else an account with the same email is linked (`users.googleId`) and logged in. Else a new person goes to `/login/google/complete`; their Google details wait in a signed `httpOnly` cookie for 15 minutes (never in the URL) and nothing is stored until they press Create account. The form uses the register rules (ADMIN is not offered); the email can't be changed. After login: the `next` page if there was one, else home.
- **Refused:** an email Google hasn't verified, an account already linked to another Google id, a cancelled sign-in or Cancel on the complete page, an expired or changed Google cookie. Each goes back to `/login` with a message.
- **Without the settings:** `/login` and `/register` show "Login with Google isn't set up yet." instead of the button, and `/login/google` sends you back to `/login` with that message. Nothing crashes.
- **No password:** an account made with Google has `passwordHash` empty. Password login answers the same "Email or password is wrong." (`401`); Forgot password can set a password.
- **Roles:** a new account gets `STUDENT` or `ALUMNI` like register; an admin can change it on `/admin/users`.
- **Never logged or shown:** the code, the tokens, the state and the client secret. `/login/google` is left out of Next's development request log, `withLogger` logs only the path, and `lib/redact.ts` replaces `code=`, `state=` and token values and the secret.
- **Limitations:** the Google start is rate limited in memory (10 per IP in 15 minutes, see ddd.md Rate limiting). The Google app is in **testing mode** for the course: only the Google accounts added as test users can log in, and Google shows an "unverified app" notice.


#### Access rules

Every page, form and API endpoint has exactly one rule, in **one rules map, `lib/access.ts`**. The full table, row by row, is in [ddd.md](ddd.md) (Access rules). In short:

| Rule | Pages and forms | API |
| --- | --- | --- |
| **public** | `/`, `/about`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/login/google` and its callback (Week 11), `/announcements`, `/announcements/:id`, the 404, 403 and 500 pages, Log out | `POST /api/login`, `/api/register`, `/api/logout`, `/api/forgot-password`, `/api/reset-password` (Week 11); `GET /api/announcements(/:id)`; Swagger; `/api/health`, `/hello`, `/sum` (no data) |
| **logged in** | `/users`, `/users/:id`, `/jobs`, `/me` and its forms (always your own data) | `GET /api/me`, `/api/users`, `/api/users/:id`, `/api/users/:id/jobs` |
| **student or alumni** (Week 11; admins get the 403 page or `403`: admins don't apply for jobs) | Apply on `/jobs`, `/me/applications` and Withdraw (always your own data) | `POST /api/jobs/:id/applications` (as yourself, status `applied`) |
| **owner or admin** | `/users/:id/edit` and its form; Delete a user | `PUT`/`PATCH`/`DELETE /api/users/:id`; `GET /api/users/:id/applications`; `GET /api/jobs/:id/applications` and `PATCH /api/applications/:id` (the posting's owner, never the applicant) |
| **admin only** | `/admin` and its sections and forms (`/admin/mail` too, Week 11); "Add a user"; "Post an announcement", `/announcements/:id/edit` and Delete an announcement | `GET /api/users/export.csv`, `POST /api/mail/test`, `POST /api/users`, `PATCH /api/users/:id/role`, `POST /api/users/:id/jobs`, `PATCH`/`DELETE /api/jobs/:id`, `DELETE /api/applications/:id`, `POST /api/announcements`, `PUT`/`PATCH`/`DELETE /api/announcements/:id` |

**What happens otherwise.** Pages: not logged in → `303` to `/login?next=<path>`; wrong role or not the owner → the 403 page. API: `401` `{ "error": "Not logged in." }` or `403` `{ "error": "Forbidden", "reason": "..." }`, both logged by `withLogger`.

**How it is built.** `withAuth` wraps the API handlers, pages call `guardPage`, and every server action calls `guardForm` itself (an action can be posted to any page). `proxy.ts` sends visitors without a cookie to `/login` early. All of them ask the same `decide()` in `lib/access.ts`.

#### Navigation, user pages and admin panel

- **Navigation by role:** the header comes from one list, `lib/navigation.ts`, and shows an item only if `can()` from `lib/access.ts` allows its page. Logged out: Home, About, Announcements, Log in, Register. `STUDENT` and `ALUMNI`: Home, About, Announcements, Users, Jobs, and **your name as a dropdown** (Week 11) with My profile, My applications and Log out. `ADMIN`: the same plus Admin, but the dropdown is only My profile and Log out (admins don't apply for jobs, so no My applications, and no Apply button on `/jobs`). The dropdown opens with one click or Enter, closes with Escape, a click outside or choosing an item, works without JavaScript, and on a phone opens inside the header. Your role badge (Student, Alumni or Admin) and a Log out button are on `/me`. The current page is marked with `aria-current="page"`.
- **Your pages** (always the session user, never an id from the URL or a form): `/me` shows your details, an edit form for full name, school, graduation year and the career info (not email or role), and Change password. `/me/applications` lists your applications with Withdraw. `/jobs` lists every posting with Apply, or "Applied" once you applied (a second application is refused); Apply and My applications are for students and alumni only, an admin sees the list without them and manages applications on `/admin/applications`.
- **Admin panel** (admin only, "Admin" in the menu): `/admin` (users by role and the counts), `/admin/stats` (statistics, Week 11), `/admin/users` (change a role, edit, delete), `/admin/announcements` (post, edit, delete), `/admin/jobs` (create for a chosen owner, edit, delete) and `/admin/applications` (change the status to applied, reviewed, hired or rejected, or delete) and `/admin/mail` (send a test mail, Week 11). Safety rules in the model: an admin can't delete their own account, and the last admin can't be demoted or deleted.

#### Alumni Directory (Week 11)

`/users` is the directory, for every logged-in user (the access rules are unchanged).

- **Search and filters:** `q` matches part of the name or the current company (case ignored); `role`, `graduationYear`, `city` and `sector` must match exactly (city with case ignored), and every filter given must match. The year, city and sector dropdowns list only values that are saved, so no option is empty.
- **Sort and pages:** `sort=name` (default, A–Z with Turkish letter order) or `sort=year` (newest first, people with no year last); 10 per page with `page`. A page after the last shows the last one.
- **In the URL:** the filter form is a plain GET form (it works without JavaScript), so a link like `/users?role=ALUMNI&city=Istanbul&sort=year` can be shared. The page ignores a wrong value; `GET /api/users` answers `400` with the first one.
- **Count, Clear filters, empty state:** "13 users found, showing 1–10", a Clear filters link when any filter is set, and "No one matches these filters." when nothing does.
- **Built with Prisma only** (`UserModel.searchDirectory` and `directoryOptions`, no raw SQL). The migration `20261208160000_full_name_turkish_collation` gives `users.fullName` the Turkish ICU collation, so names sort C, Ç, D … S, Ş, T (the Alpine database image otherwise sorts by bytes, putting Ç and Ş after Z).
- **Email privacy:** a user's email is shown only to an admin and to the user themselves, on `/users` ("Hidden" otherwise), on `/users/:id` (no Email line) and in `GET /api/users` and `GET /api/users/:id` (no `email` key). `/me`, `GET /api/me` and the admin panel are unchanged.
- **Phone:** the filters stack in one column and the table scrolls sideways.
- Rules and details: [ddd.md](ddd.md), "Alumni directory" and "Email privacy".

#### Admin statistics and CSV export (Week 11)

- **`/admin/stats`** (admin only; "Statistics" in the `/admin` sections): totals (users, alumni, students, admins), the **employed** share (alumni with a current company, as a number and a percent), and bar lists for **alumni per graduation year**, **alumni per sector** (a typed sector counts under "Other"), and the **top 10 cities** and **top 10 companies**. The numbers come from Prisma `count` and `groupBy` (`UserModel.stats`, no raw SQL). The bars are plain CSS in the brand colours (navy on pale); each one has its label, number and percent as text, and the bar itself is hidden from screen readers.
- **CSV export** (admin only): **Download CSV** on `/users` exports **every** user matching the current search, filters and sort (not just the page you see), through `GET /api/users/export.csv`, which takes the same query. Columns: name, email, role, graduation year, company, job title, city, sector. UTF-8 with a BOM, so Excel shows ç, ğ, ı, ö, ş, ü. A cell starting with `=`, `+`, `-` or `@` (or a tab or carriage return) gets a leading `'`, so a spreadsheet never runs it as a formula. Only these columns are read from the database: never password hashes, Google ids or session data.
- **Access:** both are admin only (`lib/access.ts`); for anyone else the page is the 403 page and the endpoint answers `401`/`403`. The Download CSV button is hidden for everyone but admins.
- Rules and details: [ddd.md](ddd.md), "Statistics" and "CSV export".

#### Demo accounts

The seed (`npx prisma db seed`) creates one account per role. They all use the **demo-only** password `homecoming-demo`: development only, never on a hosted database.

| Email | Role | What to try |
| --- | --- | --- |
| `admin@homecoming.test` | `ADMIN` | `/admin` and every admin page; edit anyone's career info on `/users/:id/edit` |
| `alumni@homecoming.test` | `ALUMNI` | A graduate (2020) with career info: `/me` to edit it, `/users/42` to see it, `/jobs` to apply |
| `student@homecoming.test` | `STUDENT` | A student with no career info: `/me`, `/jobs`, `/me/applications` |

`.test` is a domain reserved for testing, so these can't be anyone's real address. Running the seed again resets them (and deletes every other account).

#### Try it

1. **As a seeded user:** the seed's users are `ALUMNI` or `STUDENT`, and all share the **demo-only** password `homecoming-demo` (development only, never for a real account or a hosted database). `/users` and `/api/users` need a login, so take a first email from the database: `docker compose exec db psql -U alumni -d alumni -c "SELECT email, role FROM users ORDER BY id LIMIT 5;"`. Log in on `/login`; after that, `/users` and `GET /api/users` list everyone else's email.
2. **As an admin:** log in as `admin@homecoming.test` (Demo accounts), or register your own account on `/register`, then run `npm run make-admin -- <your email>` and reload: the header shows **Admin**. More admins can be made on `/admin/users`.
3. **Resetting:** running the seed again (`npx prisma db seed`) deletes every account and session, your own admin too, so register and run `make-admin` again afterwards.

#### Security notes and limitations

- **Rate limiting (Week 11):** 5 failed logins per IP and email in 15 minutes block that pair for 15 minutes; forgot password, register and the Google start are limited too (see [ddd.md](ddd.md), Rate limiting). **In memory:** the counts reset when the server restarts, and a client can fake its IP without a trusted proxy.
- **No CSRF tokens:** forms and the API rely on the `SameSite=Lax` session cookie (and the Origin check Next.js does for server actions); there is no separate CSRF token.
- **Login with Google (Week 11):** the Google app is in testing mode for the course (only its listed test users can log in).
- **No email verification:** anyone can register with any email address. A forgotten password can be reset since Week 11.
- **Hiding is only looks:** a menu item or button you may not use is hidden, but the guard on the page, form or endpoint is the real check.

### Design

How login and access work: see Authentication and Authorization in this appendix.

The [Brand kit](BRAND.md) sets the look of **Alumnest**: the name and promise, the colours (with their contrast ratios), fonts, shapes, voice, wordmark and motion. Since Week 11 the look is **"bright editorial"**: an airy, mostly flat page in `#F9F8F6` with a faint grain, white cards with thin borders instead of shadows, navy (`#13426F`) Source Serif 4 headlines at weight 400, Inter for everything else, one blue accent (`#0254A5`) for links, the current item and focus rings, a radius of 12 (pills for the sign-up button and tags), a floating frosted header and a dense navy footer. The homepage has a centred hero, two-column feature sections with large pale (or navy) rounded cards, and a FAQ with divider rows.

The [Design rules](DESIGN.md) say how the pages use it: three references (layout, table, empty state), the CSS variables for `:root`, and the rules for the layout, the stylesheet and the components (one card, one button family with one hover, one standalone link, one table, one form width, one empty state). Motion is subtle: the page content fades in, cards and table rows enter one after another, cards lift 2px on hover, link underlines slide in, buttons change colour and shrink slightly when pressed, and the homepage numbers count up once; people with `prefers-reduced-motion: reduce` get no movement. In the website forms, errors are shown in plain words ("Full name is required."); the JSON API keeps its own messages.


Screenshots of every page (1440 px wide, some at 390 px) are in [docs/design/](docs/design/), with [`/users`](docs/design/before-users.png) and [`/users/1`](docs/design/before-user.png) from before Week 9 for history.

### ⚠️ Current Limitations

- **The database must be running.** Users and announcements are stored in PostgreSQL, so the `db` container must be up and the migrations applied (see the Database section). Without it, the pages show the 500 page (the homepage still shows, without its numbers) and the API answers `500` `{ "error": "Internal server error" }`; both work again as soon as the database is back. Running the seed deletes all users, announcements, job postings and applications and inserts fake data.
- **A refused form without JavaScript shows the 404 page.** When the access guard refuses a form sent by a browser without JavaScript, Next.js renders its "not found" page instead of the 403 page. With JavaScript it is the 403 page. Either way nothing is changed.
- **An expired cookie redirects with `307`.** Without a cookie, a protected page answers `303` to `/login` (from `proxy.ts`); with a cookie that no longer works, the page itself redirects, and Next.js uses `307` there.
- **Rate limits are in memory (Week 11).** Login, forgot password, register and the Google start are limited (see [ddd.md](ddd.md), Rate limiting), but the counts reset when the server restarts, aren't shared between servers, and read the client's IP from the **last** `X-Forwarded-For` header.
- **No email verification.** Anyone can register with any email address, including one that isn't theirs (a password reset exists since Week 11).
- **Old reset tokens stay in the table.** Used and expired rows of `password_resets` are kept until the seed (or a later clean-up job) removes them; they can't be used again.
- **Old sessions are deleted only when used.** An expired session's row is removed the next time its cookie is sent; rows of browsers that never come back stay until the seed (or a later clean-up job) removes them.
- **Demo-only password.** Every seeded user (and every user that existed before the Week 10 migration) has the password **`homecoming-demo`**. It is for development only, is written in this README and in the code, and must never be used for a real account or on a hosted database.
- **Users from `/api/users` and the `/users` form can't sign in at first.** They get the hash of a random password; they can choose one with "Forgot your password?" (Week 11).
- **The `/users/:id/edit` form can't clear `school`.** Empty name, email, age or school fields keep their old value (`/me` can clear the school, and empty career fields are cleared). A `PUT` through the API replaces the whole user.
- **No automated tests yet.** Routes have been checked by hand, with curl, Postman and Swagger; CI only checks that the image starts and `/api/health` answers.
- **`logs/error.log` keeps growing.** There is no rotation or size limit. Delete the file when it gets too big; it is created again on the next error.
- **The job posting title limit is checked by the app only.** The `title` column is `text` with no length limit, so rows written outside the app could be longer than 120 characters.

### 🏫 Course Information

- **Course:** Web Programming
- **Department:** Management Information Systems, Istanbul University
- **Student:** Anberin Ahmadi
- **Evaluation:** The instructor will select the student project that best demonstrates a working website to actually implement and use as the department's official alumni tracking platform.

---

### 📄 License

This project was developed for academic purposes as part of the Web Programming course at Istanbul University. It is not licensed for external use, redistribution, or commercial purposes without permission.
