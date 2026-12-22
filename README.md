# Alumnest

**Stay connected after graduation.**

Alumnest is the alumni tracking system of the Management Information Systems Department, Istanbul University: a full-stack web app that keeps the department in touch with its graduates and lets students and alumni find each other and share jobs. It was built as a semester project for the Web Programming course.

**Contents:** [Live](#live) · [Run it in 5 minutes](#run-it-in-5-minutes) · [About](#about) · [Prior Coursework: System Analysis & Design](#prior-coursework-system-analysis--design) · [Features](#features) · [Tech Stack](#tech-stack) · [Architecture](#architecture) · [Layers](#layers) · [Outside services](#outside-services) · [All Routes](#all-routes) · [API Documentation](#api-documentation) · [Middleware](#middleware) · [Auth](#auth) · [Design](#design) · [Current Limitations](#current-limitations) · [Getting Started](#getting-started) · [Deploy (Week 12)](#deploy-week-12) · [Database](#database) · [Course Information](#course-information) · [License](#license)

## Live

**URL:** https://alumnest-0zyc.onrender.com/

[![CI](https://github.com/AnbarAhmadi/alumni/actions/workflows/ci.yml/badge.svg)](https://github.com/AnbarAhmadi/alumni/actions/workflows/ci.yml)

Render's free plan: the site sleeps after 15 minutes without visitors (the next visit takes up to a minute), the disk is empty again on each deploy, and the free database expires after 30 days.

Setup and deployment are also in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md), and the data design in [ddd.md](ddd.md).

---

## Run it in 5 minutes

1. **Install** [Docker Desktop](https://www.docker.com/products/docker-desktop/) (start it) and [Node.js 24](https://nodejs.org/) (22.18+ also works; the seed runs a `.mts` file directly).
2. **Clone** and open the folder:
   ```bash
   git clone https://github.com/AnbarAhmadi/alumni.git
   cd alumni
   ```
3. **Settings:** copy the example file and fill in the values (`cp .env.example .env`; in PowerShell `Copy-Item .env.example .env`).
   - **Required:** `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` (any values you like, for the local database) and `DATABASE_URL` (the same three values in `postgresql://USER:PASSWORD@localhost:5432/DB`).
   - **Optional:** `MAILTRAP_API_TOKEN`, `MAILTRAP_INBOX_ID`, `MAIL_FROM` (mail: welcome and password reset; without them no mail is sent, everything else works), `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APP_URL` (Login with Google; without them the button says it isn't set up).
   - Never commit `.env` (it is git-ignored).
4. **Database, packages, data and app:**
   ```bash
   docker compose up -d db        # PostgreSQL in Docker
   npm install
   npx prisma generate            # the Prisma Client (git-ignored, so a fresh clone needs it)
   npx prisma migrate deploy      # create the tables
   npx prisma db seed             # fake development data + the 3 demo accounts
   npm run dev
   ```
5. **Open** http://localhost:3000 and log in with a demo account (password `homecoming-demo`, development only):

   | Email | Role |
   | --- | --- |
   | `admin@homecoming.test` | Admin: `/admin`, `/admin/stats`, Download CSV on `/users` |
   | `alumni@homecoming.test` | Alumni, with career info |
   | `student@homecoming.test` | Student |

6. **Your own admin:** register on `/register`, then `npm run make-admin -- you@example.com`.

### Troubleshooting

- **`Cannot connect to the Docker daemon` / `P1001: Can't reach database server`:** Docker Desktop isn't running, or `db` isn't up. Start Docker Desktop, then `docker compose up -d db` and check `docker compose ps` (the `db` service is `healthy`).
- **PowerShell: "running scripts is disabled on this system" for `npm`/`npx`:** allow scripts for this window only: `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`, then run the command again.
- **`Cannot find module '../generated/prisma/client'` or Prisma type errors:** run `npx prisma generate`. Do it again after every change to `prisma/schema.prisma` (and after `npm install` on a fresh clone).
- **Port in use (`EADDRINUSE: 3000` or `5432`):** another app uses the port. Stop it, or run the app on another port: `npm run dev -- -p 3001`. For `5432`, stop the other PostgreSQL (the `db` container publishes 5432).
- **"Too many attempts, try again later":** the login, register, forgot-password and Google limits (see [ddd.md](ddd.md), Rate limiting). Wait 15 minutes, or restart `npm run dev` (the counts are in memory).
- More: Getting Started and Database below, and [ddd.md](ddd.md).

---

## About

Alumnest, the web-based alumni tracking system, is a centralized platform built to strengthen the connection between Istanbul University and its graduates, since universities frequently lose contact with students after graduation. It aims to replace scattered, department-by-department record-keeping with one central database, keep alumni information current through user-driven profile updates, and help current students and graduates connect for mentorship and professional networking.

All project decisions and progress, including architecture, design and each round of development, are documented and version-controlled in this repository as the semester unfolds.

---

## Prior Coursework: System Analysis & Design

The analysis and design of this system were completed earlier in the **System Analysis and Design** course. There we produced the full documentation (requirements, use cases, process models, ERD, UI mockups and UML diagrams) and also developed a working system. This Web Programming project carries that work forward into working code. Where it differs from the original design (see Current Limitations), the difference is stated explicitly.

---

## Features

This project is being built incrementally over the semester. Status is updated weekly.

- [x] **Week 2:** Next.js setup, first routes (`/hello`, `/hello/:name`, `/sum/:a/:b`), home and About pages
- [x] **Week 3:** Users JSON API with full CRUD (`/api/users`), health check, Swagger UI
- [x] **Week 4:** MVC refactor (one model, two controllers, view components), `/users` web pages with list, create, view, edit and delete, and an Announcements module (model, two controllers, routes, `/announcements` pages)
- [x] **Week 5:** Docker setup (Dockerfile and Docker Compose), a PostgreSQL container with a persistent volume, and the data design documentation (`ddd.md`)
- [x] **Week 6:** Job postings and applications: two new tables (migration and seed), their API (`/api/users/:id/jobs`, `/api/jobs/:id/applications`, `/api/users/:id/applications`) and a user's job postings on the `/users/:id` page
- [x] **Week 7:** Validation rules for job postings (title required, at most 120 characters), a request logger (`withLogger`), one JSON 404 shape with a reason for the whole API (with a catch-all route), a safe `500` answer for unexpected errors, an error log file (`logs/error.log`) and one generic 404 page for the website
- [x] **Week 9:** A design system and a new look under the name **Alumnest**: a brand kit ([BRAND.md](BRAND.md)) and design rules ([DESIGN.md](DESIGN.md)), one stylesheet built from CSS variables, one shared layout, a livelier homepage with real numbers and the latest announcements and job postings, redesigned users, announcements and About pages, designed 404 and 500 pages, subtle motion (off for `prefers-reduced-motion`), and one of each component (card, button hover, link, table, form, empty state)
- [x] **Week 10:** Roles and register: a `role` for every user (`ADMIN`, `ALUMNI`, `STUDENT`) and a `passwordHash` (bcrypt, through `bcryptjs`) in a new migration; a `/register` page (in the shared layout, with a "Register" link in the navigation) and `POST /api/register`, both following the register rules in [ddd.md](ddd.md); the password hash is never returned, shown or logged. The role permissions followed in the same week (see the access rules below)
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
- [x] **Week 12:** Burgundy brand, a homepage hero with campus photos and the member network, a Turkish | English switch (`next-intl`; homepage, header, footer, announcements and jobs), "Jobs & Internships" with filters for type, company and city, and a dismissible "in development" banner with a Beta pill

### Upcoming

- [x] **Hosted database:** PostgreSQL 17 on Render (see Deploy); locally it runs in Docker
- [x] **Alumni status:** `isAlumni` and `graduationYear`, stored on the user with no separate alumni table (see [ddd.md](ddd.md))
- [x] **My Profile:** graduates keep their own details and career information up to date on `/me`
- [ ] **Mentorship:** connect current students with graduates
- [ ] **Events & Reunions, Careers & Jobs, News & Success Stories, Contact** pages
- [ ] **Accounts:** email verification, and rate limits kept in a shared store (they are in memory today)

---

## Tech Stack

| Category | Technology | Notes |
| --- | --- | --- |
| Language | TypeScript | TypeScript 7 for type checking; the TypeScript 6 API is installed alongside it because ESLint needs it |
| Framework | Next.js 16 (App Router), React 19 | Pages, API routes and server actions all live in `app/` |
| Languages of the site | `next-intl` | Turkish (default) and English, in `messages/` |
| Runtime | Node.js | Developed with Node.js 24 |
| Architecture | MVC | Models in `models/`, API and web controllers in `controllers/`, React view components in `components/` |
| Data storage | PostgreSQL, through the models in `models/` | Data is kept when the server or the containers restart |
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

---

## Architecture

- `app/`: the pages, forms (server actions) and API routes.
- `components/`: the reusable interface pieces.
- `controllers/`: turn a request into a model or service call and an answer.
- `services/`: the app logic for outside jobs.
- `providers/`: the code that talks to outside companies.
- `models/`: data types, validation and database access.
- `lib/`: shared helpers, such as the access map and the guard.
- `prisma/`: the database migrations and seed data.
- `i18n/` and `messages/`: language setup and the Turkish and English texts.
- `scripts/`: start-up and maintenance scripts.
- `public/`: static files.
- `docs/`: deployment notes and design screenshots.
- `proxy.ts`: the Next.js middleware.

Details: [ddd.md](ddd.md).


### Project Structure

Every file that is committed to the repository, with what it does:

```
alumni/
├── app/                                  # Next.js App Router: a file's folder path is its URL
│   ├── layout.tsx                        # The one layout: development banner, header, one centred column, footer; loads the fonts; reads the logged-in user and the language
│   ├── page.tsx                          # Home page (/): photo hero with two buttons, real counts, the newest announcements and job postings, questions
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
│   ├── SiteHeader.tsx                    # The header: university logo, "Istanbul University Alumni" wordmark, Beta pill, main bar, language switch, account menu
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
├── i18n/                                 # Week 12: language setup (locales, the cookie, the request config)
├── messages/                             # Week 12: en.json and tr.json, the translated texts
│                                         # Also added in Week 12: components/ DevBanner, LanguageSwitch, MobileMenu, JobFilters,
│                                         # CampusSlideshow, HeaderOffset, HeroStats, NetworkBackground, RotatingWord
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

Folders that exist on a developer's machine but are **not** committed: `node_modules/` (installed packages), `.next/` (build output), `postman/` (local Postman files), `generated/` (the Prisma Client, made by `npx prisma generate`) and `logs/` (`error.log`, written by the app when an unexpected error happens). The `.env` file is not committed either: it holds the real local settings, and only the template `.env.example` is in Git.

---

### MVC Architecture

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

---

## Layers

The six layers:

- **Route** (`app/`): the file's place decides the URL; it passes the request on.
- **Middleware** (`proxy.ts`, and the `withLogger` wrapper on every API handler): runs around a route, for the login redirect, the request log and the safe `500`.
- **Controller** (`controllers/`): reads the request, calls a model or a service, and decides the answer.
- **Model** (`models/`): validates the data and is the only code that touches the database.
- **View** (`components/` and the pages in `app/`): shows what it is given.
- **Service** (`services/`): the app logic for one outside job. A **Provider** (`providers/`), used only by a service, is the only code that talks to the outside company.

### Layers for outside work (Week 11)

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

## Outside services

| Service | Purpose | Env keys | When it is down |
| --- | --- | --- | --- |
| **Mailtrap** (Email Sandbox) | Sends the welcome mail, the password reset link and the admin's test mail (`/admin/mail`). The sandbox only catches mail; nothing reaches a real inbox | `MAILTRAP_API_TOKEN`, `MAILTRAP_INBOX_ID`, `MAIL_FROM`, `APP_URL` | Mail isn't sent; registration still works |
| **Google** (OAuth 2.0) | "Log in with Google" on `/login` and `/register`: logs in or links an account with the same verified email, or lets a new person complete their profile | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APP_URL` | Google login doesn't work; email and password login does |

### Details (Week 11)

| Service | Company | Used for | Code | Settings in `.env` (names only) |
| --- | --- | --- | --- | --- |
| Mailing | Mailtrap (Email Sandbox API) | **Built:** a test mail an admin sends from `/admin/mail` or `POST /api/mail/test`; a welcome mail after register; the reset-password mail (Week 11) | `services/MailService.ts`, `services/mailTemplates.ts` (the mail logic and look) and `providers/MailtrapProvider.ts` (the Mailtrap code) | `MAILTRAP_API_TOKEN`, `MAILTRAP_INBOX_ID`, `MAIL_FROM`, `APP_URL` |
| Login with Google | Google (OAuth 2.0, authorization-code flow) | **Built:** "Log in with Google" on `/login` and `/register`; logs in a linked account, links an account with the same verified email, or lets a new person complete their profile on `/login/google/complete`. See Login with Google below and ddd.md | `services/GoogleAuthService.ts` (the rules) and `providers/GoogleAuthProvider.ts` (the Google code, plain HTTPS) | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APP_URL` |

- The values go only in `.env`, which is never committed; `.env.example` has the same names with placeholders.
- **The app starts and runs without them.** They are read only when a mail is sent. `/admin/mail` then shows a notice naming the missing settings (names only), sending answers "Mail isn't set up yet.", and the API answers `503` with the missing names.
- **Failures:** if Mailtrap refuses the mail or can't be reached (10 s timeout), the page says "The mail could not be sent. Try again later." and the API answers `502`. The details (Mailtrap's status and error text) go to the terminal and `logs/error.log`. The API token is never shown, returned or logged (`lib/redact.ts` also replaces it with `[redacted]`).
- **Mail look:** each mail has a plain-text part and a small HTML part with inline styles in the BRAND.md colours (email clients ignore stylesheets): the burgundy "Alumnest" wordmark on the `#F9F8F6` page colour, a white card with a thin border, radius 12 and a burgundy top bar, a burgundy pill button for a link, and a footer link to `APP_URL`.

### Set up mail

1. Create a free Mailtrap account and open **Sandboxes** (Email Testing). Open your sandbox: its id is the number in the address, `https://mailtrap.io/sandboxes/<id>`.
2. Create an API token (Mailtrap: **Settings → API Tokens**) with access to that sandbox.
3. Add these four lines to your `.env` (never to `.env.example`, never committed):

   | Variable | Value |
   | --- | --- |
   | `MAILTRAP_API_TOKEN` | The token from step 2 (secret) |
   | `MAILTRAP_INBOX_ID` | The sandbox id from step 1 (digits only) |
   | `MAIL_FROM` | The sender address, for example `alumnest@example.com` |
   | `APP_URL` | The site's address for the link in the mails, for example `http://localhost:3000` |

4. Restart `npm run dev` (or `docker compose up -d --build`: `docker-compose.yml` passes the four variables to the `web` service, empty if not set).
5. Log in as an admin, open `/admin/mail` (or "Mail" on `/admin`) and send a test mail. It appears in your Mailtrap sandbox. From a terminal: `curl -b cookies.txt -X POST http://localhost:3000/api/mail/test -H "Content-Type: application/json" -d '{"to":"you@example.com","subject":"Hello","message":"A test."}'`.
- **Mailtrap's sandbox only catches test mail.** Every mail sent through the sandbox lands in the Mailtrap inbox of the project, where it can be read; it never reaches a real inbox. This is on purpose for development: no real person gets a mail by mistake.

---

## All Routes

### Web pages

| URL | Method | What it shows or does |
| --- | --- | --- |
| `/` | GET | Home page: a photo hero with the headline, Sign up (logged out) or See all users (logged in) and Read announcements; the number of users, announcements and job postings; the newest announcements and job postings; and the questions. If the database can't be reached, it still shows, with a short message instead of the numbers |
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
| `/admin` | GET | Admin only (Week 10): the dashboard: users by role (admins, alumni, students), the number of announcements, job postings and applications, and the sections (Users; Announcements, Job postings and Applications come next) |
| `/admin/users` | GET, POST (forms) | Admin only (Week 10): every user with name, email, role, alumni and graduation year; a role dropdown with Save, Edit (`/users/:id/edit`) and Delete. A safety rule that blocks a change is shown at the top in plain words, for example "You can't delete your own admin account." |
| `/admin/mail` | GET, POST (form) | Admin only (Week 11): a test mail form (recipient, the admin's own email by default; subject; message). The result is shown under the form: "Test mail sent to … Open your Mailtrap sandbox to read it.", or a short reason. A notice at the top names any missing mail setting |
| `/admin/stats` | GET | Admin only (Week 11): totals, the employed share, alumni per graduation year and per sector, top 10 cities and companies, as CSS bars with the numbers as text |
| `/jobs` | GET, POST (form) | Logged in: "Jobs & Internships", newest first, with filters for type (job or internship), company and city in the URL, and Apply for students and alumni |
| `/announcements` | GET | A count line ("5 announcements."), the announcements as cards, newest first (date, title, 2-line preview, Read more), and the "Post an announcement" form; "No announcements yet. Post the first one." when there are none |
| `/announcements` | POST (form) | Post an announcement, or delete one from its card |
| `/announcements/:id` | GET | One announcement: title, date and full message, a link back to the list, and Edit and Delete buttons |
| `/announcements/:id` | POST (form) | Delete the announcement |
| `/announcements/:id/edit` | GET | Edit form filled with the announcement's data |
| `/announcements/:id/edit` | POST (form) | Save changes (only the filled-in fields change) |
| Any other URL, for example `/banana` | GET | The 404 page: "404", "There is no page at this address." and a button back to the home page, with status `404` |

The `POST` rows are form submissions handled by server actions. An unknown or invalid id (`/users/9999`, `/users/abc`, also on the `/edit` pages and for announcements) and any unknown page URL (`/banana`) show the 404 page (`app/not-found.tsx`) with a `404` status and a button back to the home page. If a page fails on the server (for example the database is down), the 500 page (`app/error.tsx`) is shown instead, with status `500`. The JSON API keeps its own JSON 404 and 500.

### JSON API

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
| POST | `/api/login` (Week 10) | `email`, `password` (both required) | `200` the user (as for register, never a hash) and a `Set-Cookie` with `homecoming_session` (`HttpOnly`, `SameSite=Lax`, `Path=/`, 7 days; `Secure` in production) | `400` a field is missing (`field`), `401` `{ "error": "Email or password is wrong." }` for an unknown email or a wrong password, `415` |
| POST | `/api/forgot-password` (Week 11) | `email` (required, valid format) | `200` `{ "message": "If this email has an account, we sent a link." }`, always the same, whether or not the account exists | `400` email missing or malformed (`field`), `415` |
| POST | `/api/reset-password` (Week 11) | `token` (from the mail), `password` (at least 8 characters), `confirmPassword` (the same) | `200` `{ "message": "Your password was changed. Log in with your new password." }`; every session of the user is deleted | `400` `"This reset link isn't valid."`, `"…has expired."` or `"…was already used."` (`field: "token"`), or a password rule; `415` |
| POST | `/api/logout` (Week 10) | — (the cookie) | `204`, the session row deleted and the cookie cleared; also `204` when not logged in | — |
| GET | `/api/me` (Week 10) | — (the cookie) | `200` the logged-in user | `401` `{ "error": "Not logged in." }` without a cookie, or for an unknown or expired session (an expired one is deleted and its cookie cleared) |
| GET | `/api/users/:id/jobs` | — | `200` array of that user's job postings | `404` user not found |
| POST | `/api/users/:id/jobs` | `title` (required, at most 120 characters), `company` (required), `city`, `description` (optional); the user comes from the URL, and a `userId` in the body is ignored | `201` new job posting (with `userId`) | `400` invalid data, `404` user not found, `415` unsupported Content-Type |
| GET | `/api/users/:id/applications` | — | `200` the postings the user applied to, each with `jobPosting` (`id`, `title`, `company`) | `404` user not found |
| POST | `/api/jobs/:id/applications` | None: the body isn't read (Week 10). The applicant is always the logged-in user and the status is always `applied`; a `userId` or `status` sent is ignored. The posting comes from the URL | `201` new application | `401` not logged in, `404` posting not found, `409` this user already applied to this posting |
| PATCH | `/api/applications/:id` (Week 10) | `status` (required, not empty); a `userId` or `jobPostingId` is ignored. Only the owner of the posting or an admin, never the applicant | `200` updated application | `400` missing or empty `status`, `401`, `403`, `404` application not found, `415` |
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

### Error responses

| Status | When | Body |
| --- | --- | --- |
| `400` | Invalid data, or the body can't be read | `{ "error": "...", "field": "..." }` (`field` only when one field is to blame) |
| `404` | Unknown id, or unknown path under `/api` (Week 7) | Always `{ "error": "Not found", "reason": "..." }`, for example `"User 9999 does not exist"`, `"Job posting 9999 does not exist"` or `"No route GET /api/banana"` |
| `409` | The email is already used (also on register), or the user already applied to this posting | `{ "error": "...", "field": "email" }` or `{ "error": "...", "field": "jobPostingId" }` |
| `415` | Unsupported `Content-Type` on POST, PUT or PATCH | `{ "error": "Unsupported Content-Type ..." }` |
| `500` | Any unexpected error, for example the database is down (Week 7) | Always `{ "error": "Internal server error" }`: no stack trace and no internal message |

The `404` body is built once in `lib/notFound.ts`, and the `500` answer once in `lib/withLogger.ts`, so every controller and route answers the same way. A method that an existing route doesn't have (for example `DELETE /api/users`) gets Next.js's own `405` with an empty body; it is not logged.

**Duplicate emails give `409 Conflict`.** Emails are trimmed and stored in lowercase, and the database's unique index on `email` rejects a second user with the same email. The API then answers `409` with `{ "error": "\"email\" is already used by another user.", "field": "email" }`, and the `/users` forms show the same message under the email field.

### Other routes

| URL | Method | What it returns |
| --- | --- | --- |
| `/api/health` | GET | `{ "status": "ok" }` (`200`) after a simple database check, or `{ "status": "error", ... }` (`503`) when the database doesn't answer. Public, no data, not rate limited; Docker's and Coolify's health check |
| `/api/swagger` | GET | Swagger UI page |
| `/api/swagger/openapi.json` | GET | The OpenAPI spec as JSON |
| `/hello` | GET | `Hello, World!` (plain text) |
| `/hello/:name` | GET | `Hello, <Name>!` (plain text) |
| `/sum/:number1/:number2` | GET | The sum as plain text, for example `/sum/2/3` → `5`; `400` if either one isn't a number |

---

## API Documentation

With the app running (`npm run dev`), open the Swagger UI:

**http://localhost:3000/api/swagger**

The raw OpenAPI spec is at http://localhost:3000/api/swagger/openapi.json. Swagger UI is loaded from the unpkg CDN, so the page needs an internet connection.

Swagger groups the routes into twelve tags:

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

---

## Middleware

### Current pipeline

Read from `proxy.ts`, `lib/guard.ts` and `lib/withLogger.ts`.

Pages and forms:

1. `proxy.ts` (not for `/api`, Next's own files or files with an extension): a `GET` or `HEAD` for a protected page without a session cookie gets `303` to `/login?next=...`; everything else passes.
2. The language is read from its cookie (`i18n/request.ts`), and the layout reads the session user.
3. The guard: `guardPage` (pages) or `guardForm` (server actions) redirects to `/login` or shows the 403 page.
4. The controller calls the model or a service.
5. Errors: an unknown id shows the 404 page, an unexpected error the 500 page (`app/error.tsx`, or `app/global-error.tsx` if the layout fails).

API (`/api`; `proxy.ts` does not run here):

1. Next.js picks the route; a specific route wins over the catch-all `app/api/[[...slug]]/route.ts`.
2. `withLogger` starts the timer.
3. On protected routes, `withAuth` answers `401` or `403`.
4. The controller reads the input and checks rate limits where they apply (`429`); the model validates (`400`, `404`, `409`, `415`).
5. Anything thrown becomes a safe `500` and is written to `logs/error.log`.
6. `withLogger` writes one log line.

### Logging and Error Handling (Week 7)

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

---

<a id="authentication-and-authorization"></a>

## Auth

### Overview

Every user has one role, stored in `users.role`:

| Role | Who | May do |
| --- | --- | --- |
| `ADMIN` | Department staff | Everything below, plus the admin panel: manage users and their roles, announcements, job postings and applications |
| `ALUMNI` | Graduates | Use the directory (`/users`), browse and apply to jobs, edit their own profile and password, see and withdraw their own applications |
| `STUDENT` | Current students | The same as `ALUMNI` (the two roles have the same rights today; `isAlumni` says whether someone graduated) |

**Login says who you are; the access rules say what you may do.** Login turns an email and password into a session; every page, form and endpoint then checks one rule from `lib/access.ts` against that session's user.

### Register and login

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
- **Sessions:** login makes a random token (32 bytes) and sends it in the `homecoming_session` cookie (`httpOnly`, `SameSite=Lax`, `Secure` in production). The `sessions` table keeps only the token's SHA-256 hash. A session lasts **7 days**. Logging out deletes its row and clears the cookie; an expired session is rejected and deleted. Changing your password on `/me` deletes your other sessions and keeps the current one.

### Password reset (Week 11)

- **Forgot password:** `/forgot-password` or `POST /api/forgot-password` always answers "If this email has an account, we sent a link.", so nobody can find out which emails have an account. Only when the account exists is a token made and a mail sent with `<APP_URL>/reset-password?token=...`; this runs after the answer, so the timing doesn't tell either.
- **Token:** 32 random bytes; only its SHA-256 hash is stored (`password_resets.tokenHash`); valid **1 hour**; **single use** (`usedAt`, set in one transaction).
- **Reset:** a new password of at least 8 characters, confirmed. The new bcrypt hash is stored, the token is marked used (and any other open token of the user), and **all** of the user's sessions are deleted. A wrong, expired or used token gets its own clear message.
- **Never logged or returned:** the token, its hash and the passwords. `/reset-password` is left out of Next's development request log, and `lib/redact.ts` replaces `token=...` in any log line.
- **Without mail settings** nothing breaks: the answer is the same, and the failure is only logged. To test without Mailtrap, see the reset rows with `docker compose exec db psql -U alumni -d alumni -c 'SELECT id, "userId", "expiresAt", "usedAt" FROM password_resets;'` (the token itself is only in the mail).

### Login with Google (Week 11)

- **Flow:** "Log in with Google" on `/login` or `/register` opens `/login/google`, which makes a random state, keeps it (and a safe `next`) in `httpOnly` cookies (10 minutes) and sends the browser to Google. Google comes back to `/login/google/callback?code=...&state=...`; the state must equal the cookie (else refused, nobody is logged in), then the code is exchanged for Google's ID token (`sub`, `email`, `email_verified`, `name`).
- **Accounts:** an account already linked to this Google id is logged in (the normal 7-day session). Else an account with the same email is linked (`users.googleId`) and logged in. Else a new person goes to `/login/google/complete`; their Google details wait in a signed `httpOnly` cookie for 15 minutes (never in the URL) and nothing is stored until they press Create account. The form uses the register rules (ADMIN is not offered); the email can't be changed. After login: the `next` page if there was one, else home.
- **Refused:** an email Google hasn't verified, an account already linked to another Google id, a cancelled sign-in or Cancel on the complete page, an expired or changed Google cookie. Each goes back to `/login` with a message.
- **Without the settings:** `/login` and `/register` show "Login with Google isn't set up yet." instead of the button, and `/login/google` sends you back to `/login` with that message. Nothing crashes.
- **No password:** an account made with Google has `passwordHash` empty. Password login answers the same "Email or password is wrong." (`401`); Forgot password can set a password.
- **Roles:** a new account gets `STUDENT` or `ALUMNI` like register; an admin can change it on `/admin/users`.
- **Never logged or shown:** the code, the tokens, the state and the client secret. `/login/google` is left out of Next's development request log, `withLogger` logs only the path, and `lib/redact.ts` replaces `code=`, `state=` and token values and the secret.
- **Limitations:** the Google start is rate limited in memory (10 per IP in 15 minutes, see ddd.md Rate limiting). The Google app is in **testing mode** for the course: only the Google accounts added as test users can log in, and Google shows an "unverified app" notice.

### Set up Login with Google

1. In [Google Cloud Console](https://console.cloud.google.com/), create (or choose) a project.
2. **APIs & Services -> OAuth consent screen:** user type **External**, app name "Alumnest", your email as support and developer contact. Leave the app in **Testing** and add your own Google account (and your testers') under **Test users**.
3. **APIs & Services -> Credentials -> Create credentials -> OAuth client ID:** type **Web application**. Under **Authorized redirect URIs** add `http://localhost:3000/login/google/callback` (`<APP_URL>/login/google/callback`; it must match `APP_URL` exactly).
4. Copy the **Client ID** and **Client secret** into `.env` (never into `.env.example`):
   | Setting | Value |
   | --- | --- |
   | `GOOGLE_CLIENT_ID` | The client id (ends in `.apps.googleusercontent.com`) |
   | `GOOGLE_CLIENT_SECRET` | The client secret; never logged or shown |
5. Make sure `APP_URL=http://localhost:3000` is set, then restart `npm run dev` (settings are read when the app starts). "Log in with Google" now shows on `/login` and `/register`.

### Access rules

Every page, form and API endpoint has exactly one rule, in **one rules map, `lib/access.ts`**. The full table, row by row, is in [ddd.md](ddd.md) (Access rules). In short:

| Rule | Pages and forms | API |
| --- | --- | --- |
| **public** | `/`, `/about`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/login/google` and its callback (Week 11), `/announcements`, `/announcements/:id`, the 404, 403 and 500 pages, Log out | `POST /api/login`, `/api/register`, `/api/logout`, `/api/forgot-password`, `/api/reset-password` (Week 11); `GET /api/announcements(/:id)`; Swagger; `/api/health`, `/hello`, `/sum` (no data) |
| **logged in** | `/users`, `/users/:id`, `/jobs`, `/me` and its forms (always your own data) | `GET /api/me`, `/api/users`, `/api/users/:id`, `/api/users/:id/jobs` |
| **student or alumni** (Week 11; admins get the 403 page or `403`: admins don't apply for jobs) | Apply on `/jobs`, `/me/applications` and Withdraw (always your own data) | `POST /api/jobs/:id/applications` (as yourself, status `applied`) |
| **owner or admin** | `/users/:id/edit` and its form; Delete a user | `PUT`/`PATCH`/`DELETE /api/users/:id`; `GET /api/users/:id/applications`; `GET /api/jobs/:id/applications` and `PATCH /api/applications/:id` (the posting's owner, never the applicant) |
| **admin only** | `/admin` and its sections and forms (`/admin/mail` too, Week 11); "Add a user"; "Post an announcement", `/announcements/:id/edit` and Delete an announcement | `POST /api/mail/test`, `POST /api/users`, `PATCH /api/users/:id/role`, `POST /api/users/:id/jobs`, `PATCH`/`DELETE /api/jobs/:id`, `DELETE /api/applications/:id`, `POST /api/announcements`, `PUT`/`PATCH`/`DELETE /api/announcements/:id` |

**What happens otherwise.** Pages: not logged in → `303` to `/login?next=<path>`; wrong role or not the owner → the 403 page. API: `401` `{ "error": "Not logged in." }` or `403` `{ "error": "Forbidden", "reason": "..." }`, both logged by `withLogger`.

**How it is built.** `withAuth` wraps the API handlers, pages call `guardPage`, and every server action calls `guardForm` itself (an action can be posted to any page). `proxy.ts` sends visitors without a cookie to `/login` early. All of them ask the same `decide()` in `lib/access.ts`.

### Navigation, user pages and admin panel

- **Navigation by role:** the header comes from one list, `lib/navigation.ts`, and shows an item only if `can()` from `lib/access.ts` allows its page. Logged out: Home, About, Announcements, Log in, Register. `STUDENT` and `ALUMNI`: Home, About, Announcements, Users, Jobs, and **your name as a dropdown** (Week 11) with My profile, My applications and Log out. `ADMIN`: the same plus Admin, but the dropdown is only My profile and Log out (admins don't apply for jobs, so no My applications, and no Apply button on `/jobs`). The dropdown opens with one click or Enter, closes with Escape, a click outside or choosing an item, works without JavaScript, and on a phone opens inside the header. Your role badge (Student, Alumni or Admin) and a Log out button are on `/me`. The current page is marked with `aria-current="page"`.
- **Your pages** (always the session user, never an id from the URL or a form): `/me` shows your details, an edit form for full name, school, graduation year and the career info (not email or role), and Change password. `/me/applications` lists your applications with Withdraw. `/jobs` lists every posting with Apply, or "Applied" once you applied (a second application is refused); Apply and My applications are for students and alumni only, an admin sees the list without them and manages applications on `/admin/applications`.
- **Admin panel** (admin only, "Admin" in the menu): `/admin` (users by role and the counts), `/admin/stats` (statistics, Week 11), `/admin/users` (change a role, edit, delete), `/admin/announcements` (post, edit, delete), `/admin/jobs` (create for a chosen owner, edit, delete) and `/admin/applications` (change the status to applied, reviewed, hired or rejected, or delete) and `/admin/mail` (send a test mail, Week 11). Safety rules in the model: an admin can't delete their own account, and the last admin can't be demoted or deleted.

### Alumni Directory (Week 11)

`/users` is the directory, for every logged-in user (the access rules are unchanged).

- **Search and filters:** `q` matches part of the name or the current company (case ignored); `role`, `graduationYear`, `city` and `sector` must match exactly (city with case ignored), and every filter given must match. The year, city and sector dropdowns list only values that are saved, so no option is empty.
- **Sort and pages:** `sort=name` (default, A–Z with Turkish letter order) or `sort=year` (newest first, people with no year last); 10 per page with `page`. A page after the last shows the last one.
- **In the URL:** the filter form is a plain GET form (it works without JavaScript), so a link like `/users?role=ALUMNI&city=Istanbul&sort=year` can be shared. The page ignores a wrong value; `GET /api/users` answers `400` with the first one.
- **Count, Clear filters, empty state:** "13 users found, showing 1–10", a Clear filters link when any filter is set, and "No one matches these filters." when nothing does.
- **Built with Prisma only** (`UserModel.searchDirectory` and `directoryOptions`, no raw SQL). The migration `20261208160000_full_name_turkish_collation` gives `users.fullName` the Turkish ICU collation, so names sort C, Ç, D … S, Ş, T (the Alpine database image otherwise sorts by bytes, putting Ç and Ş after Z).
- **Email privacy:** a user's email is shown only to an admin and to the user themselves, on `/users` ("Hidden" otherwise), on `/users/:id` (no Email line) and in `GET /api/users` and `GET /api/users/:id` (no `email` key). `/me`, `GET /api/me` and the admin panel are unchanged.
- **Phone:** the filters stack in one column and the table scrolls sideways.
- Rules and details: [ddd.md](ddd.md), "Alumni directory" and "Email privacy".

### Admin statistics and CSV export (Week 11)

- **`/admin/stats`** (admin only; "Statistics" in the `/admin` sections): totals (users, alumni, students, admins), the **employed** share (alumni with a current company, as a number and a percent), and bar lists for **alumni per graduation year**, **alumni per sector** (a typed sector counts under "Other"), and the **top 10 cities** and **top 10 companies**. The numbers come from Prisma `count` and `groupBy` (`UserModel.stats`, no raw SQL). The bars are plain CSS in the brand colours (burgundy on the pale tint); each one has its label, number and percent as text, and the bar itself is hidden from screen readers.
- **CSV export** (admin only): **Download CSV** on `/users` exports **every** user matching the current search, filters and sort (not just the page you see), through `GET /api/users/export.csv`, which takes the same query. Columns: name, email, role, graduation year, company, job title, city, sector. UTF-8 with a BOM, so Excel shows ç, ğ, ı, ö, ş, ü. A cell starting with `=`, `+`, `-` or `@` (or a tab or carriage return) gets a leading `'`, so a spreadsheet never runs it as a formula. Only these columns are read from the database: never password hashes, Google ids or session data.
- **Access:** both are admin only (`lib/access.ts`); for anyone else the page is the 403 page and the endpoint answers `401`/`403`. The Download CSV button is hidden for everyone but admins.
- Rules and details: [ddd.md](ddd.md), "Statistics" and "CSV export".

### Demo accounts

The seed (`npx prisma db seed`) creates one account per role. They all use the **demo-only** password `homecoming-demo`: development only, never on a hosted database.

| Email | Role | What to try |
| --- | --- | --- |
| `admin@homecoming.test` | `ADMIN` | `/admin` and every admin page; edit anyone's career info on `/users/:id/edit` |
| `alumni@homecoming.test` | `ALUMNI` | A graduate (2020) with career info: `/me` to edit it, `/users/22` to see it, `/jobs` to apply |
| `student@homecoming.test` | `STUDENT` | A student with no career info: `/me`, `/jobs`, `/me/applications` |

`.test` is a domain reserved for testing, so these can't be anyone's real address. Running the seed again resets them (and deletes every other account).

### Try it

1. **As a seeded user:** the seed's users are `ALUMNI` or `STUDENT`, and all share the **demo-only** password `homecoming-demo` (development only, never for a real account or a hosted database). `/users` and `/api/users` need a login, so take a first email from the database: `docker compose exec db psql -U alumni -d alumni -c "SELECT email, role FROM users ORDER BY id LIMIT 5;"`. Log in on `/login`; after that, `/users` and `GET /api/users` list everyone else's email.
2. **As an admin:** log in as `admin@homecoming.test` (Demo accounts), or register your own account on `/register`, then run `npm run make-admin -- <your email>` and reload: the header shows **Admin**. More admins can be made on `/admin/users`.
3. **Resetting:** running the seed again (`npx prisma db seed`) deletes every account and session, your own admin too, so register and run `make-admin` again afterwards.

### Security notes and limitations

- **Rate limiting (Week 11):** 5 failed logins per IP and email in 15 minutes block that pair for 15 minutes; forgot password, register and the Google start are limited too (see [ddd.md](ddd.md), Rate limiting). **In memory:** the counts reset when the server restarts, and a client can fake its IP without a trusted proxy.
- **No CSRF tokens:** forms and the API rely on the `SameSite=Lax` session cookie (and the Origin check Next.js does for server actions); there is no separate CSRF token.
- **Login with Google (Week 11):** the Google app is in testing mode for the course (only its listed test users can log in).
- **No email verification:** anyone can register with any email address. A forgotten password can be reset since Week 11.
- **Hiding is only looks:** a menu item or button you may not use is hidden, but the guard on the page, form or endpoint is the real check.

---

## Design

How login and access work: see [Authentication and Authorization](#authentication-and-authorization).

The [Brand kit](BRAND.md) sets the look of **Alumnest**: the name and promise, the colours (with their contrast ratios), fonts, shapes, voice, wordmark and motion. The look is **"bright editorial"**: an airy, mostly flat page in `#F9F8F6` with a faint grain, white cards with thin borders instead of shadows, Source Serif 4 headlines at weight 400 and Inter for everything else, a radius of 12 (pills for the sign-up button and tags), a floating frosted header and a dense footer. Since Week 12 the one brand colour is **burgundy `#550001`** (headings, buttons, links, the footer; `#3D0001` on hover, `#F5E6E7` as tint), defined in `app/globals.css`; it replaced the navy and blue of Week 11. The header shows the university logo and the "Istanbul University Alumni" wordmark, and the homepage has a full-width hero with campus photos, followed by the numbers, the latest announcements and job postings, and the questions.

The [Design rules](DESIGN.md) say how the pages use it: [three references](docs/design/references.md) (layout, table, empty state), the CSS variables for `:root`, and the rules for the layout, the stylesheet and the components (one card, one button family with one hover, one standalone link, one table, one form width, one empty state). Motion is subtle: the page content fades in, cards and table rows enter one after another, cards lift 2px on hover, link underlines slide in, buttons change colour and shrink slightly when pressed, and the homepage numbers count up once; people with `prefers-reduced-motion: reduce` get no movement. In the website forms, errors are shown in plain words ("Full name is required."); the JSON API keeps its own messages.

### Before and after: `/users`

| Before | After |
| --- | --- |
| ![The /users page before the redesign](docs/design/before.png) | ![The /users page after the redesign](docs/design/after.png) |

Three generic flaws of the baseline (`before.png`):

1. **Repeated buttons:** every row has View, Edit and Delete at almost equal weight. View repeats the name link, and the red Delete draws the eye most.
2. **Raw database table:** it shows ID and Age columns and gives every field the same emphasis, like a default CRUD screen rather than an alumni directory.
3. **Form stuck under the table:** "Add a user" sits below all rows in a wide, mostly empty card. The "+ New user" button at the top exists only to reach it.

### Page paths

- Public and account: `/`, `/about`, `/register`, `/login`, `/login/google/complete`, `/forgot-password`, `/reset-password`
- Announcements and jobs: `/announcements`, `/announcements/[id]`, `/announcements/[id]/edit`, `/jobs`
- Users: `/users`, `/users/[id]`, `/users/[id]/edit`, `/me`, `/me/applications`
- Admin: `/admin`, `/admin/announcements`, `/admin/applications`, `/admin/jobs`, `/admin/jobs/[id]/edit`, `/admin/mail`, `/admin/stats`, `/admin/users`
- Exercises: `/hello`, `/hello/[name]`, `/sum/[number1]/[number2]`

### Screenshots

These were taken in Week 11, before the burgundy colour, the new homepage, the language switch and the current header.

Taken with reduced motion (so the final state shows), 1440 px wide, full page; three at phone width (390 px). The user lists are cropped to the top rows. The logged-in pages were retaken in Week 11 for the new header, as the demo alumni (other people's emails show as "Hidden") or the demo admin; every email in them is a made-up `@example.com` or `.test` address. They are in [docs/design/](docs/design/).

| Homepage | Homepage, phone |
| --- | --- |
| ![The homepage](docs/design/after-home.png) | ![The homepage at phone width](docs/design/after-home-phone.png) |

| Announcements | One announcement | Jobs |
| --- | --- | --- |
| ![The announcements list](docs/design/after-announcements.png) | ![One announcement](docs/design/after-announcement.png) | ![The jobs page](docs/design/after-jobs.png) |

| Users | A user | Users, phone |
| --- | --- | --- |
| ![The users table](docs/design/after-users.png) | ![A user's profile](docs/design/after-user.png) | ![The users page at phone width](docs/design/after-users-phone.png) |

| Log in | Register |
| --- | --- |
| ![The login page](docs/design/after-login.png) | ![The register page](docs/design/after-register.png) |

| Admin dashboard | Admin: users |
| --- | --- |
| ![The admin dashboard](docs/design/after-admin.png) | ![The admin users page](docs/design/after-admin-users.png) |

| Admin: statistics (Week 11) | My profile (Week 11: role badge and Log out) |
| --- | --- |
| ![The admin statistics page: totals, the employed share and bar lists](docs/design/after-admin-stats.png) | ![My profile with the role badge and a Log out button](docs/design/after-me.png) |

| Header account menu, open (Week 11) | Header account menu, phone |
| --- | --- |
| ![The header with the user's name menu open: My profile, My applications, Log out](docs/design/after-header-menu.png) | ![The account menu opening inside the header at phone width](docs/design/after-header-menu-phone.png) |

| 404 page | 500 page |
| --- | --- |
| ![The 404 page](docs/design/after-404.png) | ![The 500 page](docs/design/after-500.png) |

Before Week 9, for history: [`/users`](docs/design/before-users.png) and [`/users/1`](docs/design/before-user.png).

---

## Current Limitations

- **The database must be running.** All data is stored in PostgreSQL, so the `db` container must be up and the migrations applied (see the Database section). Without it, the pages show the 500 page (the homepage still shows, without its numbers) and the API answers `500` `{ "error": "Internal server error" }`; both work again as soon as the database is back. Running the seed deletes all users, announcements, job postings and applications and inserts fake data.
- **A refused form without JavaScript shows the 404 page.** When the access guard refuses a form sent by a browser without JavaScript, Next.js renders its "not found" page instead of the 403 page. With JavaScript it is the 403 page. Either way nothing is changed.
- **An expired cookie redirects with `307`.** Without a cookie, a protected page answers `303` to `/login` (from `proxy.ts`); with a cookie that no longer works, the page itself redirects, and Next.js uses `307` there.
- **Rate limits are in memory (Week 11).** Login, forgot password, register and the Google start are limited (see [ddd.md](ddd.md), Rate limiting), but the counts reset when the server restarts, aren't shared between servers, and read the client's IP from the **last** `X-Forwarded-For` header.
- **No email verification.** Anyone can register with any email address, including one that isn't theirs (a password reset exists since Week 11).
- **Old reset tokens stay in the table.** Used and expired rows of `password_resets` are kept until the seed (or a later clean-up job) removes them; they can't be used again.
- **Old sessions are deleted only when used.** An expired session's row is removed the next time its cookie is sent; rows of browsers that never come back stay until the seed (or a later clean-up job) removes them.
- **Demo-only password.** Every seeded user (and every user that existed before the Week 10 migration) has the password **`homecoming-demo`**. It is for development only, is written in this README and in the code, and must never be used for a real account or on a hosted database.
- **Users from `/api/users` and the `/users` form can't sign in at first.** They get the hash of a random password; they can choose one with "Forgot your password?" (Week 11).
- **The edit form can't clear a field.** Empty fields keep their old value, so `school` can't be removed from the web form. A `PUT` through the API replaces the whole user.
- **Paging only in the directory.** `/users` has search, filters, sorting and 10 per page; announcements, job postings and the admin lists show everything at once. `/jobs` has filters but no text search or paging.
- **Partly translated.** The homepage, header, footer, announcements and jobs pages are in Turkish and English; the other pages (About, Users, profile, admin, login and register) are in English only, and so are the Delete button and its confirmation on the announcements pages.
- **Low contrast of the Beta pill.** Its rose `#E8737B` text is about 2.8:1 on white, below the 4.5:1 of WCAG AA.
- **No automated tests yet.** Routes have been checked by hand, with curl, Postman and Swagger.
- **`logs/error.log` keeps growing.** There is no rotation or size limit. Delete the file when it gets too big; it is created again on the next error.
- **`logs/error.log` inside Docker doesn't last.** The `web` container writes it to `/app/logs`, and it is lost when the container is replaced (on Render, on each deploy). The full error is also in `docker compose logs web`.
- **The job posting title limit is checked by the app only.** The `title` column is `text` with no length limit, so rows written outside the app could be longer than 120 characters.

---

## Getting Started

### Prerequisites

- Node.js 24 (developed with it); 22.18+ also works. Prisma 7 needs 20.19+, but the seed and `make-admin` run `.mts` files directly, which needs Node 22.18+
- npm

The app needs the PostgreSQL database: Docker Desktop must be running, and a `.env` file is needed (`cp .env.example .env`). The **Database** section below has the full steps from zero (start `db`, run the migrations and the seed).

### Install and run

```bash
npm install
npm run dev
```

Then open:

| URL | What you'll see |
| --- | --- |
| http://localhost:3000 | Home page |
| http://localhost:3000/users | Users pages: list, create, view, edit, delete |
| http://localhost:3000/api/users | The users as JSON |
| http://localhost:3000/announcements | Announcements pages: list, create, view, edit, delete |
| http://localhost:3000/api/announcements | The announcements as JSON |
| http://localhost:3000/api/swagger | Swagger API documentation |
| http://localhost:3000/api/health | Health check |
| http://localhost:3000/banana | The generic "Page not found" page (any unknown URL) |

To try the API from a terminal, log in as an admin (one you made with `npm run make-admin`, see step 6 below) and create a user with curl. Creating users is admin only (Week 10):

```bash
curl -c cookies.txt -X POST http://localhost:3000/api/login \
  -H "Content-Type: application/json" \
  -d '{"email":"<your admin email>","password":"<your password>"}'
curl -i -b cookies.txt -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{"fullName":"Zeynep Arslan","email":"zeynep.arslan@example.com","age":23,"school":"Istanbul University"}'
```

A successful request returns `201 Created` with the new user. Without the cookie it is `401`, and as a non-admin `403`.

### Environment Variables

The settings for Docker Compose live in a `.env` file in the project root. Create it from the template:

```bash
cp .env.example .env
```

| Variable | What it is for | Development value in `.env.example` |
| --- | --- | --- |
| `POSTGRES_USER` | The PostgreSQL user that the `db` service creates | `alumni` |
| `POSTGRES_PASSWORD` | That user's password | `change_me` (a placeholder only; put your own secret password in `.env`) |
| `POSTGRES_DB` | The database that the `db` service creates | `alumni` |
| `DATABASE_URL` | Connection string used on your computer (host `localhost`) by the app (`npm run dev`), the migrations and the seed; keep it in sync with the three values above | `postgresql://alumni:change_me@localhost:5432/alumni` |
| `MAILTRAP_API_TOKEN` (Week 11) | The Mailtrap API token; secret, never logged. Optional: without it, mail isn't set up | `your_mailtrap_api_token` (placeholder) |
| `MAILTRAP_INBOX_ID` (Week 11) | The id of your Mailtrap sandbox (digits) | `your_sandbox_id` (placeholder) |
| `MAIL_FROM` (Week 11) | The sender address of the mails | `alumnest@example.com` |
| `APP_URL` (Week 11) | The site's address, for the link in the mails, Google's redirect address and redirects. Week 12: cookies are `secure` only when it starts with `https://` | `http://localhost:3000` |
| `GOOGLE_CLIENT_ID` (Week 11) | The Google OAuth client id. Optional: without it, Login with Google isn't set up | `your_google_client_id` (placeholder) |
| `GOOGLE_CLIENT_SECRET` (Week 11) | The Google OAuth client secret; never logged | `your_google_client_secret` (placeholder) |
| `ADMIN_EMAIL` (Week 12) | Optional. A Google login with this **verified** email gets `ADMIN`; at container start the account with this email is promoted only if it has signed in with Google. Password registration never makes an admin | `admin@example.com` (placeholder) |
| `SEED_DEMO` (Week 12) | Optional. `true`: at container start, the demo seed runs, but **only if the users table is empty** | empty |
| `DEMO_PASSWORD` (Week 12) | Production seed only: the password of the demo accounts `alumni@` and `student@homecoming.test` (at least 12 characters). Not set: no demo accounts, and the fake users get random passwords. Local development ignores it and keeps `homecoming-demo` | placeholder |
| `PORT` (Week 12) | The port the app listens on inside the container | `3000` |

- Inside Docker, `docker-compose.yml` builds the web container's own `DATABASE_URL` (host `db`) from the three `POSTGRES_*` values; it doesn't use the one in `.env`. The four mail settings, the two Google settings, `ADMIN_EMAIL`, `SEED_DEMO` and `DEMO_PASSWORD` are passed through from `.env` to the `web` service (empty when not set). See Set up mail.
- **`.env` is git-ignored and must never be committed.** It is your real, local file.
- **`.env.example` is the committed template.** It contains only development values and no real secrets. When a new variable is needed, add it there with a comment.
- `docker-compose.yml` has **no default user or password**, so no password is in it. If `POSTGRES_USER` or `POSTGRES_PASSWORD` is missing, Docker Compose stops with a message such as `Set POSTGRES_PASSWORD in .env (copy .env.example to .env)`. Only `POSTGRES_DB` has a default (`alumni`).

### Running with Docker

With Docker Desktop running, build and start the app in a container:

```bash
docker compose up --build
```

Then open http://localhost:3000 (the same URLs as above work). Since Week 12 the `web` container applies the migrations itself when it starts (`prisma migrate deploy`, never a reset), so a new, empty `postgres_data` volume works too; add `SEED_DEMO=true` to `.env` to fill an **empty** database with the demo data. The request log is in `docker compose logs web`. To stop and remove the container:

```bash
docker compose down
```

The image is the same one Coolify builds (see Deploy with Coolify): a multi-stage build on `node:24-alpine` that runs the Next.js standalone server as the non-root `node` user (see `Dockerfile` and `docker-compose.yml`). `docker compose ps` shows `web` as `healthy` once `/api/health` answers.

#### The database service (`db`)

`docker compose up --build` (or `docker compose up -d --build` to run in the background) starts two services:

| Service | What it is |
| --- | --- |
| `web` | The Next.js app on http://localhost:3000. It starts only after `db` is healthy. |
| `db` | PostgreSQL 17.11 (`postgres:17.11-alpine`, a fixed version). Its data is stored in the Docker volume `postgres_data`. It is reachable only from this computer, at `127.0.0.1:5432`. |

The app gets a `DATABASE_URL` pointing at `db` and stores users and announcements there.

`docker compose ps` shows whether `db` is `healthy`. To open a database prompt:

```bash
docker compose exec db psql -U alumni -d alumni
```

**Credentials.** The user and password are read from `.env` only. `.env.example` has these development values:

```
POSTGRES_USER=alumni
POSTGRES_PASSWORD=change_me
POSTGRES_DB=alumni
```

Create `.env` first with `cp .env.example .env`. Without it, Docker Compose stops and asks for `POSTGRES_USER` and `POSTGRES_PASSWORD`. Change the values in `.env` if you like. `.env` files are ignored by Git (only `.env.example` is committed). **Never commit a real `.env` file or real passwords.**

**Stopping:**

| Command | Containers | Database data (`postgres_data` volume) |
| --- | --- | --- |
| `docker compose down` | Stopped and removed | **Kept**; it is there again on the next `up` |
| `docker compose down -v` | Stopped and removed | **Deleted**, along with the volume; the next `up` starts with an empty database |

### Forgetting test

1. Start the app with `docker compose up -d --build` and check that `/api/announcements` has the 3 sample announcements.
2. Create a record: `curl -X POST http://localhost:3000/api/announcements -H "Content-Type: application/json" -d '{"title":"Forgetting test","content":"Do I survive a restart?"}'` (returns `201`).
3. Check `/api/announcements` again: there are now 4 announcements.
4. Run `docker compose down`, then `docker compose up -d`.
5. Check `/api/announcements` once more.

**Result:** the "Forgetting test" announcement was gone, and only the 3 sample announcements were left. The same happened with a user created through `/api/users`: 4 users before the restart, 3 after.

**Why:** at that time (Week 5) the data lived only in the app's memory inside the container, and that memory is erased when the container stops.

**Now:** the app stores users and announcements in PostgreSQL, so the same steps keep the record. An announcement created inside Docker was still there after `docker compose down` and `docker compose up -d`, even though both containers were new.

### Persistence test

This test checks the PostgreSQL container directly, with `psql`. It doesn't go through the app.

1. Start everything with `docker compose up -d --build`, and wait until `docker compose ps` shows `db` as `healthy` and `/api/health` returns `{"status":"ok"}`.
2. Create a table and a row: `docker compose exec db psql -U alumni -d alumni -c "CREATE TABLE persistence_test (id serial PRIMARY KEY, note text); INSERT INTO persistence_test (note) VALUES ('I should survive a restart');"`
3. Check it: `docker compose exec db psql -U alumni -d alumni -c "SELECT * FROM persistence_test;"` returns 1 row, `I should survive a restart`.
4. Run `docker compose down` (without `-v`), then `docker compose up -d`, and run the `SELECT` again.
5. Run `docker compose down -v`, then `docker compose up -d`, and run the `SELECT` again.

**Result:**
- **After `down` and `up` (step 4):** the row was still there, even though the `db` container was a new one. The `postgres_data` volume was kept.
- **After `down -v` and `up` (step 5):** the table was gone (`relation "persistence_test" does not exist`), because `-v` deleted the volume that held the database files, so PostgreSQL started with an empty database.

The app's own users and announcements are stored in this database too, so they survive `docker compose down` the same way, and are deleted by `docker compose down -v`.

### Database migrations

A migration is a versioned SQL file that changes the database structure (for example, creates a table), so every copy of the database can be brought to the same structure step by step.

The tables are defined in `prisma/schema.prisma`, and Prisma Migrate turns them into SQL in `prisma/migrations/`. The first migration, `init`, creates the `users` and `announcements` tables; the second, `add_job_postings_applications` (Week 6), adds `job_postings` and `applications`; the third, `add_user_roles_and_passwords` (Week 10), adds the `Role` enum, `users.role` and `users.passwordHash`, makes `users.age` optional, and gives the existing users a role (user 1 `ADMIN`, the others `ALUMNI` or `STUDENT`) and the hash of the demo-only password `homecoming-demo`; the fourth, `add_sessions` (Week 10), adds the `sessions` table for login; the fifth, `add_password_resets` (Week 11), adds the `password_resets` table; the sixth, `add_google_login` (Week 11), adds `users.googleId` and makes `passwordHash` optional; the seventh, `add_career_info` (Week 11), adds the six optional career columns to `users`; the eighth, `add_sector_other` (Week 11), adds `users.sectorOther`; the ninth, `full_name_turkish_collation` (Week 11), sorts `users.fullName` with Turkish rules (the `tr-x-icu` collation). Prisma runs on your computer, so it needs `DATABASE_URL` in `.env` (see Environment Variables).

```bash
docker compose up -d db        # start only the database
npx prisma migrate dev         # create a migration from schema changes and apply it
npx prisma migrate status      # check that the database is up to date
```

On a fresh database (for example after `docker compose down -v`), `npx prisma migrate dev` applies the existing migrations again. To check the tables: `docker compose exec db psql -U alumni -d alumni -c "\dt"`.

**The app uses the database:** the models read and write it through the Prisma Client (`@prisma/client` with the PostgreSQL adapter `@prisma/adapter-pg`). The client is generated into `generated/prisma/` (git-ignored); `npm run dev` and `npm run build` generate it first (`predev` and `prebuild` scripts).

---

## Deploy (Week 12)

The same Docker image runs everywhere: on your computer (`docker compose up`), in CI, on Render and on Coolify. Details: [ddd.md](ddd.md), Deployment.

### CI and CD in one minute

- **CI (continuous integration):** a machine tries every push. On every push and pull request to `main`, GitHub Actions (`.github/workflows/ci.yml`) builds the Docker image, starts it with a throwaway PostgreSQL 17, and waits until `/api/health` answers `200` (so the migrations ran, the demo seed ran and the database answers). Green tick: it works. Red cross: the log shows why. See the **Actions** tab on GitHub.
- **CD (continuous deployment):** green goes live by itself. Render watches `main` and deploys a commit only when its checks pass (`autoDeployTrigger: checksPass` in `render.yaml`).
- **Red = the old version stays.** A failed check never deploys. And if a deploy itself fails (for example a migration error, or `/api/health` never says `200`), Render keeps the previous version running.

### Deploy on Render (free, step by step)

`render.yaml` in the project root is a **Render Blueprint**: it describes the web service `alumnest` (Docker, free plan, Frankfurt, health check `/api/health`) and a free PostgreSQL 17 database `alumnest-db`. Render reads it and creates both.

1. **Push the code to GitHub** (`git push`). Wait for the green tick in the **Actions** tab.
2. **Create a Render account** at [render.com](https://render.com) and connect your GitHub account when it asks.
3. In the Render dashboard, click **New** → **Blueprint**, and **pick this repository**. Render shows what `render.yaml` will create: the web service and the database.
4. **Fill in the values** Render asks for (they are marked `sync: false` in `render.yaml`, so they never live in the code). Leave the ones you don't use empty:

| Name | What to enter |
| --- | --- |
| `APP_URL` | The service's **https** address: `https://alumnest.onrender.com` (Render shows the real one at the top of the service page; if the name was taken it has a few extra characters). No trailing slash |
| `ADMIN_EMAIL` | Your Google email: logging in with Google with it makes you the admin |
| `DEMO_PASSWORD` | A password of at least 12 characters for the demo accounts `alumni@` and `student@homecoming.test`. Empty: no demo accounts |
| `MAILTRAP_API_TOKEN`, `MAILTRAP_INBOX_ID`, `MAIL_FROM` | Optional, as in Set up mail |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional, as in Set up Login with Google (needed for the admin login above) |

   `DATABASE_URL` (from the database) and `SEED_DEMO=true` are filled in by the Blueprint; `PORT` is set by Render.
5. Click **Apply**. The first build takes a few minutes; the log is on the service's page. It is live when the status says **Live** and `<APP_URL>/api/health` shows `{"status":"ok"}`.
6. **Check `APP_URL`:** if the real address differs from what you entered, open the service → **Environment**, correct `APP_URL` and save (Render redeploys). Later changes to these values are always made there, not in `render.yaml`.
7. **Google:** in Google Cloud Console → APIs & Services → Credentials → your OAuth client, add the **Authorized redirect URI** `<APP_URL>/login/google/callback`, for example `https://alumnest.onrender.com/login/google/callback`. Then log in with Google with your `ADMIN_EMAIL`: you are the admin.
8. **From now on:** every push to `main` that passes CI goes live by itself.

**Good to know about the free plan:**

- **It sleeps.** After 15 minutes without visitors the service stops; the next visit wakes it, which takes **up to about a minute**. That is normal, not a crash.
- **The free database expires after 30 days.** Render then gives 14 days to upgrade it, then deletes it **with all its data**. For a longer demo, upgrade the database or create a new one (the next start migrates and, with `SEED_DEMO=true`, seeds it again).
- No backups, 1 GB of storage, and files written by the app (such as `logs/`) are lost when the service restarts.

### Deploy with Coolify (alternative)

Coolify builds the `Dockerfile`, runs it behind its Traefik proxy, and runs PostgreSQL in its own container.

1. **Database:** in Coolify, add a PostgreSQL resource (17) in the same project. Copy its **internal** connection URL (`postgresql://...@<container>:5432/...`).
2. **App:** add the Git repository as an application with the **Dockerfile** build pack. **Port: `3000`** (Ports Exposes). Add your domain; Traefik gives it HTTPS.
3. **Health check:** path **`/api/health`**, port `3000` (the image also has its own `HEALTHCHECK`). It answers `200 {"status":"ok"}` once the app runs and the database answers.
4. **Environment variables** (Coolify -> Environment Variables; runtime values, not build variables):

| Name | Value | Needed |
| --- | --- | --- |
| `DATABASE_URL` | The PostgreSQL resource's internal URL | **Yes** |
| `APP_URL` | The public address, for example `https://alumnest.example.com` (no trailing slash). With `https://` cookies are `secure`; over plain `http://` on an IP they aren't, so login still works | **Yes** |
| `ADMIN_EMAIL` | The email of the first admin | Recommended |
| `SEED_DEMO` | `true` only for a demo server (seeds an **empty** database once). In production the fake users get random passwords and there is **no** `admin@homecoming.test` | Optional |
| `DEMO_PASSWORD` | With `SEED_DEMO`: the password (at least 12 characters) of the demo accounts `alumni@` and `student@homecoming.test`. Not set: no demo accounts are created. Never `homecoming-demo` | Optional |
| `MAILTRAP_API_TOKEN`, `MAILTRAP_INBOX_ID`, `MAIL_FROM` | As in Set up mail | Optional |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | As in Set up Login with Google; add `<APP_URL>/login/google/callback` as a redirect URI in Google | Optional |

`PORT` (`3000`), `HOSTNAME` (`0.0.0.0`) and `NODE_ENV` (`production`) are already set in the image. Every start applies the migrations first (`prisma migrate deploy`); if that fails the app doesn't start, and Coolify's log says why. The start log shows what `SEED_DEMO` and `ADMIN_EMAIL` did, with user ids only, never a password or an email.

**The first admin:** set `ADMIN_EMAIL`, then log in with Google with that address: Google has verified it, so the account becomes an `ADMIN` (new, existing or linked). At start the container also promotes the user with that email, but **only if the account has signed in with Google** (`googleId` set) or is already an admin. A password-only account is never promoted, because anybody could have registered that email; its log line says so. `npm run make-admin` still works from a computer that reaches the database.

## Database

The project rules, including ddd.md as the source of truth, and the steps to run from zero:

### Rules

1. **[ddd.md](ddd.md) is the source of truth for the database.** Its tables, fields, types and naming rules decide what the schema should be.
2. **Tables change only through migrations, never by hand.** Edit `prisma/schema.prisma` and run `npx prisma migrate dev --name <change>`, so every database gets the same change from a file in `prisma/migrations/`.
3. **`.env` never goes to GitHub.** It holds your real local settings and passwords, and Git ignores it.
4. **`.env.example` does go to GitHub.** It is the template that shows every variable, with development-only values and no real secrets.

### Run the project from zero

**Before you start:** install Node.js (20.19+, 22.12+ or 24+; Prisma needs at least these versions), make sure Docker Desktop is running, and run `npm install` in the project folder.

**1. Copy `.env.example` to `.env`.** The `-n` flag keeps an existing `.env` instead of overwriting it. On macOS, `cp -n` then exits with status 1, which is fine.

```bash
cp -n .env.example .env
```

**2. Start the database and wait until it is healthy.** Repeat `docker compose ps db` until its status shows `(healthy)`.

```bash
docker compose up -d db
docker compose ps db
```

**3. Run the migrations.** This applies every migration in `prisma/migrations/` that the database doesn't have yet. On a fresh database it creates all six tables: `users`, `announcements`, `job_postings`, `applications`, `sessions` and `password_resets`.

```bash
npx prisma migrate deploy
```

**4. Run the seed.** First generate the Prisma Client (it is git-ignored, so a fresh clone doesn't have it). Then fill the tables with fake development data: the seed empties all six tables (so everyone is logged out and every reset link stops working) and inserts 40 fake users (`ALUMNI` or `STUDENT`, graduates with career info, a few with sector "Other" and their own sector; all with the **demo-only** password `homecoming-demo`, never for real accounts), the 3 demo accounts (see Demo accounts), 5 fake announcements, 2 or 3 job postings for each of the first 10 users (25 in total), and 30 applications between random users and postings (never the same pair twice), made with Faker using a fixed seed, so every run gives the same rows. Running it again never adds duplicates. It refuses to run when `NODE_ENV` is `production` (Week 12: except the container's `SEED_DEMO` start-up into an empty database, which uses random passwords, `DEMO_PASSWORD` and no demo admin; see Deploy with Coolify). **The seed is for development only:** it deletes everything and inserts fake people with the demo-only password; its only admin is the demo account `admin@homecoming.test` (see Demo accounts and step 6). See [ddd.md](ddd.md).

```bash
npx prisma generate
npx prisma db seed
```

**5. Start the app** at http://localhost:3000. The pages and the API read and write the database, so `/users` shows the 40 seeded users and the 3 demo accounts and `/announcements` the 5 seeded announcements.

```bash
npm run dev
```

**6. Make yourself an admin.** To try things quickly, log in as the demo admin (see Demo accounts). For your own account: register on http://localhost:3000/register, then promote it from a terminal:

```bash
npm run make-admin -- you@example.com
```

It prints for example `Ayşe Yılmaz (you@example.com, id 21) is now an admin (was STUDENT).`, or `No user has the email "…"` (exit code `1`) if nobody registered with that email. It only promotes, and never prints a password or hash. Log out and in again, or just reload: the header now shows **Admin**, and `/admin` opens. Later admins can be made on `/admin/users`. Run the seed again and your account is gone too, so register and run `make-admin` again afterwards.

**7. Log in** at http://localhost:3000/login with your account, or with any seeded user's email (from `/users`) and the **demo-only** password `homecoming-demo`. From a terminal:

```bash
curl -i -c cookies.txt -X POST http://localhost:3000/api/login \
  -H "Content-Type: application/json" \
  -d '{"email":"<a seeded email>","password":"homecoming-demo"}'
curl -b cookies.txt http://localhost:3000/api/me          # 200 with the user
curl -b cookies.txt -X POST http://localhost:3000/api/logout   # 204
```

The seed empties `sessions` too, so running it logs everyone out.

### Throw the container away

What happens to the data when the database container is removed (tested on seed data only):

| Step | Command | Users seen | Why |
| --- | --- | --- | --- |
| 1 | `docker compose down`, then `docker compose up -d db` | **20** | `down` removes the containers but keeps the `postgres_data` volume, so the new `db` container finds the same data. |
| 2 | `docker compose down -v`, then `docker compose up -d db` | **none:** `relation "users" does not exist` | `-v` also deletes the volume, so PostgreSQL starts with a brand-new, empty database without any tables. |
| 3 | `npx prisma migrate deploy`, then `npx prisma db seed` | **20** (and 5 announcements) | The migration rebuilds the tables, and the seed fills them with the same fake rows again (Faker uses a fixed seed). |

So the data lives in the volume, not in the container. Only use `docker compose down -v` when you really want to delete the data; afterwards run the migrations and the seed to rebuild it.

---

## Course Information

- **Course:** Web Programming
- **Department:** Management Information Systems, Istanbul University
- **Student:** Anberin Ahmadi
- **Evaluation:** The instructor will select the student project that best demonstrates a working website to actually implement and use as the department's official alumni tracking platform.

---

## License

This project was developed for academic purposes as part of the Web Programming course at Istanbul University. It is not licensed for external use, redistribution, or commercial purposes without permission.
