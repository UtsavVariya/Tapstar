# Tapstar

Tapstar is a Next.js application for managing NFC and QR business cards, customer setup pages, and business contact links. Customers can choose from 4 AI-generated 5-star review options (via Gemini, OpenAI, or built-in category templates) or write in their own words before posting to Google.

## Requirements

- Node.js 20.9 or later
- npm
- A PostgreSQL database for local development and production

## Local development

1. Install dependencies:

   ```powershell
   npm.cmd install
   ```

2. If `.env` does not exist, copy `.env.example` to `.env`. If you already have `.env`, keep it and update/merge the variables shown in `.env.example` rather than overwriting your existing secrets. For a local database, install Docker Desktop and start PostgreSQL from the project directory:

   ```powershell
   docker compose up -d db
   ```

   Keep the same value for `POSTGRES_PASSWORD` and the password in `DATABASE_URL`. If you already have PostgreSQL or Supabase, set `DATABASE_URL` to its connection string instead.

3. Set a unique `ADMIN_PASSWORD` (at least 16 characters) and `JWT_SECRET` (at least 32 characters). For example, generate a JWT secret with:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```

   Do not use the example values in a shared or production environment.

4. Create/update the local database from the checked-in migrations and start the app:

   ```powershell
   npm.cmd run db:migrate:dev
   npm.cmd run dev
   ```

   Open `http://localhost:3000`. Sign in to the admin panel at `/admin` using the credentials from `.env`. Prisma Studio is available in another terminal with `npm.cmd run db:studio`.

5. Optional: create a disposable demo card. This is disabled in production and never deletes existing rows:

   ```powershell
   $env:SEED_DEMO_DATA = "true"
   npm.cmd run db:seed
   Remove-Item Env:\SEED_DEMO_DATA
   ```

   The generated card password is printed once to that terminal; keep it private.

## Production deployment

1. Provision a managed PostgreSQL database and a Node.js host that supports Next.js 16. Configure the production environment variables in the host's secret manager:
   - `DATABASE_URL`: production PostgreSQL connection string (use the provider's pooled URL if required by the host).
   - `ADMIN_USERNAME` and `ADMIN_PASSWORD`: unique production credentials; password must be at least 16 characters.
   - `ADMIN_ACCESS_KEY` *(optional, recommended)*: secret string so `/admin` returns 404 unless accessed via `/admin?key=<ADMIN_ACCESS_KEY>`.
   - `JWT_SECRET`: a randomly generated secret with at least 32 characters.
   - `NEXT_PUBLIC_APP_URL`: the app's public HTTPS origin, for example `https://cards.example.com` (no path or trailing slash required).
   - `GEMINI_API_KEY` or `OPENAI_API_KEY` *(optional)*: enables live LLM review generation (otherwise built-in category templates are used).
2. Deploy the application and run `npm run db:migrate:deploy` as a release/pre-deploy command against the production database. Do not use `prisma db push` or run the demo seed in production.
3. Set the custom domain's DNS records as instructed by the hosting provider, enable its TLS/HTTPS certificate, then verify `https://your-domain/api/health` returns `{"status":"ok"}`.
4. Keep database backups enabled, restrict production database access, rotate secrets when staff access changes, and monitor host/database logs. Do not commit `.env` or paste secret values into issue trackers.

### Moving existing SQLite data

The production schema is PostgreSQL. Prisma does not convert an existing SQLite database by changing `DATABASE_URL`; the local `prisma/dev.db` is not automatically copied. Before switching a populated installation, back up the SQLite file, provision PostgreSQL, and perform a deliberate data export/import with verification. For a fresh production installation, deploy the migration to an empty PostgreSQL database.

### Operational notes

- Rate limits are stored in PostgreSQL so they are shared across app instances. Apply the migrations before serving traffic.
- `/api/health` checks database connectivity and returns HTTP 503 if the database is unavailable.
- Never run `prisma migrate reset` against production. Use reviewed migrations and take a backup before schema changes.
- Keep Next.js and other dependencies patched; run `npm audit` and review findings before releases.
