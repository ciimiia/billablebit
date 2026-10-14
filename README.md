# Timesheet

Employee time tracking app — clock in/out, weekly timesheets, projects, team management, and CSV reports.

## Stack

Next.js 15 (App Router) + TypeScript + React 19, Tailwind CSS, Prisma + PostgreSQL, custom auth (bcryptjs + jose JWT in an httpOnly cookie), Server Actions.

## Local setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in:
   - `DATABASE_URL` — a PostgreSQL connection string (e.g. from [Neon](https://neon.tech) or Vercel Postgres)
   - `AUTH_SECRET` — a long random string (e.g. `openssl rand -hex 32`)
3. Push the schema to your database:
   ```bash
   npx prisma db push
   ```
4. Run the dev server:
   ```bash
   npm run dev
   ```
5. Open [http://localhost:3000](http://localhost:3000) — since there are no users yet, you'll be redirected to `/register` to create the first (admin) account. Registration closes automatically after that.

## Deploying to Vercel

1. Push this project to a GitHub repository.
2. In Vercel, import the repository.
3. Add a Postgres database (Vercel Postgres or Neon) and connect it, or add your own `DATABASE_URL` as an environment variable.
4. Add the `AUTH_SECRET` environment variable (a long random string).
5. Deploy.
6. After the first deploy, run the schema push once against the production database:
   ```bash
   DATABASE_URL="<your production url>" npx prisma db push
   ```
7. Visit your deployed URL — you'll land on `/register` to create the first admin account.

## Notes

- Week starts on Monday (change `weekStartsOn` in `src/lib/tz.ts` to adjust).
- All day/week boundaries are computed in the viewer's local timezone via a `tz` cookie synced by `<TzSync>`, since Vercel's servers run in UTC.
- Only one running timer is allowed per user at a time.
- Employees can only see and delete their own time entries; admins can see and manage everything.
