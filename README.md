# Timesheet

Multi-tenant employee time tracking app — clock in/out, weekly timesheets, projects, team invites, and CSV reports. Each signup creates its own organization; projects, team members, and time entries are all scoped to that organization.

## Stack

Next.js 15 (App Router) + TypeScript + React 19, Tailwind CSS, Prisma + PostgreSQL (migrations, not `db push`), custom auth (bcryptjs + jose JWT in an httpOnly cookie), Server Actions.

## Local setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in:
   - `DATABASE_URL` — a PostgreSQL connection string (e.g. from [Neon](https://neon.tech) or Vercel Postgres)
   - `AUTH_SECRET` — a long random string (e.g. `openssl rand -hex 32`)
3. Apply migrations to your database:
   ```bash
   npx prisma migrate deploy
   ```
4. Run the dev server:
   ```bash
   npm run dev
   ```
5. Open [http://localhost:3000](http://localhost:3000) and go to `/register` to create your organization and its first admin account.

## Deploying to Vercel

1. Push this project to a GitHub repository.
2. In Vercel, import the repository.
3. Add a Postgres database (Vercel Postgres or Neon) and connect it, or add your own `DATABASE_URL` as an environment variable.
4. Add the `AUTH_SECRET` environment variable (a long random string).
5. Deploy — `npm run build` runs `prisma migrate deploy` automatically before building, so pending migrations are applied to the production database on every deploy.
6. Visit your deployed URL and go to `/register` to create your organization.

## Team invites

Admins invite teammates from `/team`: creating an invite generates a link (`/invite/<token>`, valid for 7 days) that the admin copies and sends themselves — no email provider is wired up, so nothing is sent automatically. The invitee opens the link, sets their name and password, and is added to the admin's organization with the chosen role.

## Database migrations

This project uses `prisma migrate` rather than `prisma db push`. To change the schema:

```bash
npx prisma migrate dev --name <description>
```

This updates `prisma/schema.prisma`'s matching migration folder under `prisma/migrations/` — commit that folder. In production, `npm run build` (via `prisma migrate deploy`) applies any migrations that haven't run yet.

## Notes

- Week starts on Monday (change `weekStartsOn` in `src/lib/tz.ts` to adjust).
- All day/week boundaries are computed in the viewer's local timezone via a `tz` cookie synced by `<TzSync>`, since Vercel's servers run in UTC.
- Only one running timer is allowed per user at a time.
- Employees can only see and delete their own time entries; admins can see and manage everyone's within their own organization.
