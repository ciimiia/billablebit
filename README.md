# BillableBit

**Know exactly where every hour went.**

[BillableBit](https://www.billablebit.com) is a team time-tracking platform built for small businesses and teams. It replaces scattered spreadsheets with one place to track work, manage projects, review timesheets, and understand how time and budgets are being used.

**Live product:** https://www.billablebit.com

## Product overview

BillableBit is organized around separate workspaces (organizations). Each organization manages its own team, clients, projects, tasks, time entries, reports, and settings.

The product is designed to support both day-to-day time tracking and the administrative workflows that happen around it.

## Features

### Time tracking
- Start and stop a live timer, with one active timer per person.
- Add time entries manually and associate them with projects, tasks, notes, and billable status.
- Review work in weekly timesheets and a calendar view.
- Use the Chrome extension to control the timer from the browser toolbar.

### Team and project operations
- Manage team members, roles, clients, projects, tasks, and tags.
- Invite teammates through time-limited invitation links.
- Apply role-based access: administrators manage and review organization data; employees access their own time records.
- Configure working hours, employment targets, holidays, and time-off types and requests.

### Reviews and reporting
- Submit, review, approve, or reject weekly timesheets.
- Approved timesheets are locked until reopened.
- Filter reports and export data to CSV, Excel (XLSX), and PDF.
- Generate monthly reports and save report filters.

### Budgets and billing
- Configure billable and cost rates.
- Track project budgets and receive budget alert emails.
- Create client invoices from tracked time and export invoices as PDF.
- Support hourly and fixed-price project pricing.

### Additional workflows
- Kiosk mode lets employees clock in and out on a shared device using an organization code and personal PIN.
- Profile settings include avatar, job title, working hours, and password management.
- Time and date calculations respect the viewer's local timezone.

## Technology

| Area | Technologies |
| --- | --- |
| Application | Next.js 15, React 19, TypeScript |
| Styling | Tailwind CSS |
| Database | PostgreSQL, Prisma ORM and migrations |
| Authentication | Custom authentication with bcryptjs and jose JWTs |
| Email | Resend (optional) |
| File storage | Vercel Blob (optional; used for avatar uploads) |
| Exports | exceljs (XLSX), @react-pdf/renderer (PDF) |
| Hosting | Vercel |

The product was independently taken from idea to deployed application, with Claude Code used as an AI-assisted development tool.

## Run locally

### Requirements

- Node.js 18.18 or later (Node 20+ recommended)
- npm
- PostgreSQL database

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy the example environment file:

```bash
cp .env.example .env
```

Set the required values:

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `AUTH_SECRET` | Yes | Secret used to sign session cookies. Generate one with `openssl rand -hex 32`. |
| `RESEND_API_KEY` | No | Enables email delivery for budget alerts. |
| `EMAIL_FROM` | No | Sender address on a domain verified with Resend. |
| `BLOB_READ_WRITE_TOKEN` | No | Enables avatar uploads through Vercel Blob. |

### 3. Apply database migrations

```bash
npx prisma migrate deploy
```

For schema changes during development, update `prisma/schema.prisma` and create a migration:

```bash
npx prisma migrate dev --name describe-your-change
```

A helper script is also included to start an embedded local PostgreSQL instance:

```bash
node scripts/start-local-db.js
```

### 4. Start the development server

```bash
npm run dev
```

Open http://localhost:3000 and visit `/register` to create an organization and its first administrator account.

### 5. Build for production

```bash
npm run build
npm start
```

The build script generates the Prisma client and applies migrations before building the Next.js application. A reachable `DATABASE_URL` is therefore required during the build.

## Chrome extension

The extension source is in [`chrome-extension/`](chrome-extension/README.md).

To install it locally:

1. Open `chrome://extensions` in Chrome.
2. Enable **Developer mode**.
3. Select **Load unpacked** and choose the `chrome-extension` directory.
4. In BillableBit, open **Settings → API tokens** and generate a token.
5. Paste the token into the extension popup and connect.

Once connected, choose a project or task, start the timer, and stop it from the toolbar. The extension uses the same account and time-tracking data as the web app.

## Repository structure

```text
src/
  actions/          Shared server actions
  app/              Next.js routes, pages and API endpoints
  components/       Shared UI components
  lib/              Authentication, time, reports, invoices and business logic
prisma/
  migrations/       Database migrations
  schema.prisma     Data model
chrome-extension/   Chrome extension source
scripts/            Local development helpers
public/              Static assets and extension package
```

## Project ownership

BillableBit was independently conceived and built from the initial idea through deployment. Product direction, feature definition, implementation decisions, and delivery were owned end to end, with Claude Code supporting the development workflow.

## License

Copyright © 2026 BillableBit. All rights reserved.