# BillableBit

**Know exactly where every hour went.**

BillableBit is an employee time tracking app for small teams. Each signup creates its own organization, and projects, people and time entries are all scoped to it. Team members track time against projects, admins review and approve it, and everyone can export it.

Live site: **[billablebit.com](https://billablebit.com)**

## Screenshots

| Dashboard | Weekly timesheet |
| --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Weekly timesheet](docs/screenshots/timesheet.png) |

| Reports | Chrome extension |
| --- | --- |
| ![Reports](docs/screenshots/reports.png) | ![Chrome extension](docs/screenshots/extension.png) |

## Features

- **Weekly timesheets** with per-project totals, plus a calendar view.
- **One-click clock in/out** with a single running timer per person.
- **Team and project management**: clients, projects, tasks, tags, and invite links for new teammates (valid for 7 days).
- **Role-based access**: admins see everything in the organization; employees see only their own hours.
- **Reports with filters** and export to **CSV, Excel (XLSX) and PDF**, plus a monthly report.
- **Timezone-correct calculations**: days and weeks are computed in the viewer's local timezone.
- **Chrome extension** to start and stop the timer from the toolbar, connected with an API token.
- **Timesheet approvals**: admins approve weeks, which locks them until reopened.
- **Time off** requests and holidays.
- **Billing**: bill and cost rates, project budgets with alert emails, and invoices with PDF export.
- **Kiosk mode**: a shared device unlocked with an organization code, where employees clock in with a personal PIN.
- **Profile settings**: avatar, job title, working hours and password change.

## Tech stack

- [Next.js 15](https://nextjs.org/) (App Router, Server Actions), React 19, TypeScript
- [Tailwind CSS](https://tailwindcss.com/)
- [PostgreSQL](https://www.postgresql.org/) with [Prisma](https://www.prisma.io/) migrations
- Custom authentication: `bcryptjs` password hashing and `jose` JWTs in an httpOnly cookie
- [Resend](https://resend.com/) for email (optional)
- [Vercel Blob](https://vercel.com/docs/storage/vercel-blob) for avatar uploads (optional)
- `exceljs` and `@react-pdf/renderer` for XLSX and PDF exports

## Getting started

### Prerequisites

- Node.js 18.18 or later (Node 20+ recommended) and npm
- A PostgreSQL database (for example [Neon](https://neon.tech), Vercel Postgres, or a local instance)

### Install

```bash
npm install
```

### Configure environment

```bash
cp .env.example .env
```

Then edit `.env`:

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `AUTH_SECRET` | Yes | Secret for signing session cookies (`openssl rand -hex 32`) |
| `RESEND_API_KEY` | No | Sends budget alert emails. When unset, emails are logged instead |
| `EMAIL_FROM` | No | Sender address, on a domain verified in Resend |
| `BLOB_READ_WRITE_TOKEN` | No | Enables avatar uploads. When unset, avatars fall back to initials |

### Database

Apply the migrations:

```bash
npx prisma migrate deploy
```

To change the schema during development, edit `prisma/schema.prisma`, then run `npx prisma migrate dev --name <description>` and commit the new folder under `prisma/migrations/`.

For a throwaway local database without installing Postgres, `node scripts/start-local-db.js` starts an embedded one on port 54329 (user and password `postgres`, data in `.pgdata`).

### Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and go to `/register` to create your organization and its first admin account.

### Build

```bash
npm run build
npm start
```

`npm run build` runs `prisma generate` and `prisma migrate deploy` before `next build`, so `DATABASE_URL` must be reachable at build time.

## Deployment (Vercel)

1. Import the repository in Vercel.
2. Add a Postgres database (Vercel Postgres or Neon) or set your own `DATABASE_URL`.
3. Set `AUTH_SECRET`, and optionally `RESEND_API_KEY`, `EMAIL_FROM` and `BLOB_READ_WRITE_TOKEN`.
4. Deploy. Pending migrations are applied on every build.

Production runs at [billablebit.com](https://billablebit.com).

## Chrome extension

The extension lives in [`chrome-extension/`](chrome-extension/README.md). To use it, load the folder unpacked at `chrome://extensions`, generate a token under **Settings → API tokens**, and paste it into the extension popup.

## Project structure

```
src/
  app/            Next.js routes (app/, api/, kiosk/, blog/, login, register, invite)
  components/     Shared UI components
  lib/            Auth, time and timezone helpers, reports, invoices, email, budgets
  actions/        Shared server actions
prisma/           Schema and migrations
chrome-extension/ Browser extension source
scripts/          Local development helpers
public/           Static assets
docs/screenshots/ README images
```

## License

Copyright © 2026 BillableBit. All rights reserved.
