# Alumnest

**Stay connected after graduation.**

**Live site:** https://alumnest-0zyc.onrender.com/
Note: this runs on Render's free plan, so the site goes to sleep after 15 minutes without visitors. The first visit afterwards can take up to a minute to wake it up.

Alumnest is the alumni tracking system of the Management Information Systems Department, Istanbul University: a full-stack web app that keeps the department in touch with its graduates and lets students and alumni find each other and share jobs. It was built as a semester project for the Web Programming course.

## Features

- **Accounts and roles:** register, log in, password reset; roles `ADMIN`, `ALUMNI`, `STUDENT`, checked by one access map.
- **Alumni directory:** search and filter by name, company, role, graduation year, city and sector; sorting and paging; emails visible only to admins and the user themselves.
- **Career profiles:** company, job title, city, sector, LinkedIn and a short bio.
- **Admin:** manage users, announcements, job postings and applications; statistics and CSV export.
- **Jobs and applications:** postings, apply and withdraw (students and alumni).
- **Announcements** from the department.
- **Login with Google** and **mail** (welcome and password reset, through Mailtrap).

## Tech stack

TypeScript, Next.js 16 (App Router) with React 19, PostgreSQL 17 with Prisma, Docker, GitHub Actions and Render.

## Run it in 5 minutes

1. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) (start it) and [Node.js 24](https://nodejs.org/) (22.18+ also works).
2. Clone the repository: `git clone https://github.com/AnbarAhmadi/alumni.git && cd alumni`
3. Copy the settings file and fill in the values (see Environment values): `cp .env.example .env` (PowerShell: `Copy-Item .env.example .env`). Never commit `.env`.
4. Start the database, the data and the app:
   ```bash
   docker compose up -d db
   npm install
   npx prisma generate
   npx prisma migrate deploy
   npx prisma db seed
   npm run dev
   ```
5. Open http://localhost:3000.

**Your own admin:** register on `/register`, then `npm run make-admin -- you@example.com`.

### Demo accounts

The seed creates these, all with the password `homecoming-demo` (local development only):

| Email | Role |
| --- | --- |
| `admin@homecoming.test` | Admin: `/admin`, `/admin/stats`, CSV export on `/users` |
| `alumni@homecoming.test` | Alumni, with career info |
| `student@homecoming.test` | Student |

They keep the `@homecoming.test` domain from before the rename to Alumnest: `.test` can never belong to a real person, and existing databases and the seed keep working.

### Troubleshooting

- **`Cannot connect to the Docker daemon` or `P1001`:** start Docker Desktop, then `docker compose up -d db`; check `docker compose ps` shows `db` as `healthy`.
- **PowerShell "running scripts is disabled":** `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`, then run again.
- **`Cannot find module '../generated/prisma/client'`:** run `npx prisma generate` (again after every schema change).
- **Port in use (`EADDRINUSE` 3000 or 5432):** stop the other program, or `npm run dev -- -p 3001`.
- **"Too many attempts, try again later":** wait 15 minutes or restart `npm run dev`.

## Environment values

| Name | What it is | Needed |
| --- | --- | --- |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | The local Docker database (`POSTGRES_DB` defaults to `alumni`) | Required locally |
| `DATABASE_URL` | PostgreSQL connection string, matching the three values above | Required |
| `APP_URL` | The site's address, for mail links, Google and secure cookies | Required on a server; needed for mail and Google |
| `MAILTRAP_API_TOKEN`, `MAILTRAP_INBOX_ID`, `MAIL_FROM` | Mail through Mailtrap | Optional |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Login with Google | Optional |
| `ADMIN_EMAIL` | A Google login with this verified email becomes admin | Optional |
| `SEED_DEMO` | `true`: at container start, seed an **empty** database | Optional |
| `DEMO_PASSWORD` | Production seed: password of the demo alumni and student (12+ characters) | Optional |
| `PORT` | The port inside the container (default 3000) | Optional |

## Layers: Controller, Service, Provider

- **Controller** (`controllers/`): reads the request, calls a model or a service, decides the answer.
- **Service** (`services/`): the app logic for one outside job. It never talks to the outside company itself.
- **Provider** (`providers/`): the only code that talks to the outside company. Changing mail company means a new provider file and one line in `services/MailService.ts`.

Models (`models/`) are the only code that touches the database. Example, the welcome mail after `POST /api/register`:

```
ApiUserController.register ──► UserModel.register ──► PostgreSQL        (the account is saved)
        └──► MailService.sendWelcomeMail ──► MailtrapProvider ──► Mailtrap  (after the answer)
```

Full details: [ddd.md](ddd.md), appendix.

## Outside services

| Service | What it does | Env names |
| --- | --- | --- |
| **Mailtrap** (Email Sandbox) | Sends the welcome mail, the password reset link and the admin's test mail (`/admin/mail`). The sandbox only catches mail; nothing reaches a real inbox | `MAILTRAP_API_TOKEN`, `MAILTRAP_INBOX_ID`, `MAIL_FROM`, `APP_URL` |
| **Google** (OAuth 2.0) | "Log in with Google" on `/login` and `/register`: logs in or links an account with the same verified email, or lets a new person complete their profile | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APP_URL` |

Code: `services/MailService.ts` with `providers/MailtrapProvider.ts`, and `services/GoogleAuthService.ts` with `providers/GoogleAuthProvider.ts`.

The app starts and runs without either one: mail isn't sent, and the Google button says it isn't set up. A failed welcome mail never stops registration.

Setup steps: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). How each flow works: [ddd.md](ddd.md) (Mail, Login with Google).

## Auth

- **Register** (`/register`, `POST /api/register`): as Alumni or Student, with a password of at least 8 characters; you are logged in on the page.
- **Login** (`/login`, `POST /api/login`): a wrong email and a wrong password get the same answer. Log out from the header menu or `/me`.
- **Sessions:** last 7 days in an `httpOnly` cookie; the database keeps only a hash of the token. Passwords are stored only as bcrypt hashes.
- **Roles:** `ADMIN`, `ALUMNI`, `STUDENT`. Admin can't be chosen at registration.
- **Access rules:** one map, `lib/access.ts`, gives every page, form and API endpoint one rule: public, logged in, student or alumni, owner or admin, or admin only. Hidden buttons are only looks; the guard is the real check.
- **Password reset** (`/forgot-password`): always the same answer; the mailed link works once, for 1 hour, and a reset logs you out everywhere.
- **Rate limits:** login, register, forgot password and Google sign-in.

Full details: [ddd.md](ddd.md) (Access rules, Login and sessions, Password reset).

## Deploy

**Render (free):**
1. Push to GitHub and wait for the green CI check (**Actions** tab).
2. In Render: **New → Blueprint** and pick this repository; `render.yaml` creates the web service `alumnest` and a free database `alumnest-db`.
3. Fill in the values it asks for. Set `APP_URL` to the service's `https` address (`https://alumnest.onrender.com`).
4. In Google Cloud, add `<APP_URL>/login/google/callback` as a redirect URI.
5. Every push to `main` that passes CI goes live. The free service sleeps after 15 minutes (the next visit takes about a minute), and the free database expires after 30 days.

**Coolify** and the full notes: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## More

- [ddd.md](ddd.md): data design, rules, all routes, project structure, limitations
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): setup, database, mail, Google, deployment
- [BRAND.md](BRAND.md) and [DESIGN.md](DESIGN.md): look and design rules
- API docs (app running): http://localhost:3000/api/swagger

Course project of Anberin Ahmadi (Web Programming, Istanbul University). Not licensed for external use or redistribution without permission.
