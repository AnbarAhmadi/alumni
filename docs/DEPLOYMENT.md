# Setup and deployment

Running Alumnest locally, the database, mail and Google setup, and deployment. Moved from the [README](../README.md).

## 🚀 Getting Started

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

## 🚢 Deploy (Week 12)

The same Docker image runs everywhere: on your computer (`docker compose up`), in CI, on Render and on Coolify. Details: [ddd.md](../ddd.md), Deployment.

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

**Slow free CPU and the demo seed:** passwords are hashed before the seed's database transaction, which may take up to 2 minutes. If the seed still fails, the log shows `[start] ERROR: the demo seed failed` and the app starts without demo data; the next restart tries again (the users table is still empty). A failed database migration still stops the start.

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

## 🗄️ Database

### Rules

1. **[ddd.md](../ddd.md) is the source of truth for the database.** Its tables, fields, types and naming rules decide what the schema should be.
2. **Tables change only through migrations, never by hand.** Edit `prisma/schema.prisma` and run `npx prisma migrate dev --name <change>`, so every database gets the same change from a file in `prisma/migrations/`.
3. **`.env` never goes to GitHub.** It holds your real local settings and passwords, and Git ignores it.
4. **`.env.example` does go to GitHub.** It is the template that shows every variable, with development-only values and no real secrets.

### Run the project from zero

**Before you start:** install Node.js 24 (22.18+ also works), make sure Docker Desktop is running, and run `npm install` in the project folder.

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

**4. Run the seed.** First generate the Prisma Client (it is git-ignored, so a fresh clone doesn't have it). Then fill the tables with fake development data: the seed empties all six tables (so everyone is logged out and every reset link stops working) and inserts 40 fake users (`ALUMNI` or `STUDENT`, graduates with career info, a few with sector "Other" and their own sector; all with the **demo-only** password `homecoming-demo`, never for real accounts), the 3 demo accounts (see Demo accounts), 5 fake announcements, 2 or 3 job postings for each of the first 10 users (25 in total), and 30 applications between random users and postings (never the same pair twice), made with Faker using a fixed seed, so every run gives the same rows. Running it again never adds duplicates. It refuses to run when `NODE_ENV` is `production` (Week 12: except the container's `SEED_DEMO` start-up into an empty database, which uses random passwords, `DEMO_PASSWORD` and no demo admin; see Deploy with Coolify). **The seed is for development only:** it deletes everything and inserts fake people with the demo-only password; its only admin is the demo account `admin@homecoming.test` (see Demo accounts and step 6). See [ddd.md](../ddd.md).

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
| 1 | `docker compose down`, then `docker compose up -d db` | **43** | `down` removes the containers but keeps the `postgres_data` volume, so the new `db` container finds the same data. |
| 2 | `docker compose down -v`, then `docker compose up -d db` | **none:** `relation "users" does not exist` | `-v` also deletes the volume, so PostgreSQL starts with a brand-new, empty database without any tables. |
| 3 | `npx prisma migrate deploy`, then `npx prisma db seed` | **43** (and 5 announcements) | The migration rebuilds the tables, and the seed fills them with the same fake rows again (Faker uses a fixed seed). |

So the data lives in the volume, not in the container. Only use `docker compose down -v` when you really want to delete the data; afterwards run the migrations and the seed to rebuild it.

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
