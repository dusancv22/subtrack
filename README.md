# SubTrack

Know what you pay every month. SubTrack is a web app for people and households who want to track personal and shared subscriptions and see renewals before they hit.

<img src="docs/images/hero.png" alt="SubTrack dashboard showing a monthly total of $253.85, a yearly total of $3,046.16 and a list of upcoming renewals with due-soon badges" width="100%">

## What it does

Streaming services, software plans and household bills renew on different days and at different prices, so it is easy to lose track of what you really spend. SubTrack keeps every subscription in one list, adds up your monthly and yearly costs, and highlights what renews in the next few days. Subscriptions you share with a partner or housemates live in a shared group, separate from your personal ones.

## Features

- **Monthly and yearly totals**, split into personal and shared spending, with daily, weekly and yearly plans converted to monthly amounts.
- **Upcoming renewals for the next 14 days**, color-coded: amber when a renewal is a week or less away (stronger at one day or less), red when it is overdue, plus a separate alert listing overdue payments.
- **Personal and joint subscriptions** in separate tabs. Shared subscriptions carry a badge with the group's name, and you can add, edit and delete both kinds.
- **Shared groups**: create a group, add people who already have an account (no email is sent), and see each group's number of subscriptions, its monthly and yearly total and the cost per member.
- **Payment methods**: save cards (last four digits only), PayPal or bank accounts, mark a default, link each subscription to the card that pays for it, and get a warning before a card expires.
- **Works on phones and desktops**: sidebar navigation on wide screens, a compact header and scrolling menu on small ones.
- **Private by default**: Row Level Security in the database means you only get your own subscriptions and payment methods, plus the shared subscriptions of groups you belong to. Only a group's creator can add people to it.

## Screenshots

<img src="docs/images/subscriptions.png" alt="Subscriptions page on the Joint Subscriptions tab, showing four Household subscriptions with group badges, next payment dates and payment methods" width="100%">

*Joint subscriptions for a household group, each with its group badge, next payment date and the card that pays for it.*

<img src="docs/images/demo.gif" alt="Animated demo: adding a Dropbox Plus subscription at $11.99 a month, after which it appears in the upcoming renewals and the monthly total rises from $253.85 to $265.84" width="100%">

*Adding a subscription: it shows up in upcoming renewals and the totals update straight away.*

<p align="center">
  <img src="docs/images/mobile.png" alt="SubTrack dashboard on a phone-sized screen, with the monthly and yearly totals stacked in cards" width="300">
</p>

*The dashboard on a phone-sized screen.*

## How it works

SubTrack is a single-page React app that talks directly to Supabase. There is no custom backend server: Supabase Auth handles sign-in, and every table is protected by Row Level Security policies in Postgres, so the database itself decides which rows each signed-in user can read or change.

Inside the app, pages use small React Query hooks (`src/hooks/`) that call a services layer (`src/services/`). Only the services layer talks to Supabase. React Query caches the results and refreshes them after each change.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/architecture-dark.png">
  <img src="docs/images/architecture-light.png" alt="In the browser, pages call React Query hooks, which call a services layer. The services layer signs in through Supabase Auth, queries Postgres (protected by Row Level Security) over REST, and calls database functions over RPC; a trigger creates a profile row for each new user." width="100%">
</picture>

The diagram's source is [`docs/diagrams/architecture.html`](docs/diagrams/architecture.html). The whole database (tables, policies and functions) is defined in one migration, [`supabase/migrations/20261202000000_baseline_schema.sql`](supabase/migrations/20261202000000_baseline_schema.sql). Demo data lives in [`supabase/seed.sql`](supabase/seed.sql).

## Tech stack

| Area | Tools |
|---|---|
| Frontend | React 18, TypeScript, Vite 5 |
| UI | Tailwind CSS, shadcn/ui (Radix UI), lucide-react icons |
| Data and forms | TanStack Query v5, React Hook Form |
| Backend | Supabase: Auth, Postgres with Row Level Security, database functions (RPC) |
| Tests | Vitest, React Testing Library, MSW |
| Deployment | Static build; config included for Vercel, Netlify and Docker (nginx) |

Built with AI-assisted development (Claude). Architecture, review and testing by Dusan.

## Getting started

### Prerequisites

- Node.js 20 or newer (tested with Node 23.8 and npm 11.1)
- Docker, for the local Supabase services
- [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started) 2.x (tested with 2.101)

### Install and run

```bash
git clone https://github.com/dusancv22/subtrack.git
cd subtrack
npm install

# Start Supabase locally. The first start applies the migration and loads the demo data.
supabase start

# Create your environment file, then paste in API_URL and ANON_KEY
# from `supabase status -o env` as VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
cp .env.example .env

npm run dev
```

The app runs at <http://localhost:3000>. Sign in with the demo account:

- Email: `demo@example.com`
- Password: `demo-password`

To wipe the local database and load the demo data again, run `supabase db reset`. The demo renewal dates are relative to the day you reset, so the dashboard always has upcoming renewals to show.

Every variable is described in [`.env.example`](.env.example) and [`docs/development/ENVIRONMENT_SETUP.md`](docs/development/ENVIRONMENT_SETUP.md).

### Other commands

| Command | What it does |
|---|---|
| `npm run build` | Checks the environment variables, type-checks and builds to `dist/` |
| `npm run typecheck` | TypeScript check without building |
| `npm run lint` | ESLint (currently reports existing warnings and errors, see Status) |

## Tests

```bash
npx vitest run        # one run of the whole suite (npm test starts Vitest in watch mode)
npm run typecheck     # TypeScript, including the test files
supabase test db      # database policy tests (needs `supabase start`)
```

The app tests use Vitest and React Testing Library. Supabase is never contacted: [MSW](https://mswjs.io) answers every request, and any request it does not expect fails the test, so no database is needed.

What they cover:

- **Subscription form and add dialog:** field validation, the next billing date that follows the billing cycle, submitting and error states.
- **Payment methods:** the form, card display, the inline "add payment method" modal, the React Query hooks and the service functions.
- **Groups and dates:** the group service calls and messages, and the date helpers the form uses so a billing date is the same calendar day in every time zone.
- **An integration suite** (`npm run test:integration`) that runs the payment methods list and forms through the real hooks and services, with MSW standing in for the database.
- **Database policies** ([`supabase/tests/group_membership_test.sql`](supabase/tests/group_membership_test.sql), run with `supabase test db`): signed in as different users, they check that nobody can add themselves to someone else's group or read its shared subscriptions, that only the creator can invite, and that creating a group, inviting and leaving work.

There are no tests yet for the dashboard or sign-in.

Current result, measured on 3 December 2026: `npx vitest run` passes all 307 tests in 13 files (the same in the New York, Los Angeles, Tokyo, Auckland and UTC time zones), and `supabase test db` passes all 16 database checks.

## Project structure

```
src/
  components/   UI by feature: dashboard, subscriptions, groups, payment-methods, auth, ui (shadcn)
  hooks/        React Query hooks, one file per area
  services/     All Supabase calls
  pages/        Route-level pages
  types/        Shared TypeScript types
supabase/
  migrations/   Baseline schema: tables, Row Level Security, functions
  tests/        Database policy tests (supabase test db)
  seed.sql      Demo users, group, payment methods and subscriptions
docs/           Setup, deployment and design notes
scripts/        Environment validation, health check and setup helpers
```

## Status and roadmap

SubTrack is a portfolio project and a work in progress.

**Works today:** sign-up and sign-in, the dashboard totals and upcoming renewals, personal and joint subscription lists, adding, editing and deleting subscriptions, payment methods with expiry warnings, creating groups and adding members, the groups overview, and the responsive layout.

**Not finished yet:**

- **Group details.** The group details dialog (member list, removing members, group settings) is not finished yet. Adding a member works from the group's menu and adds people who already have an account; no email is sent.
- **Settings page.** It shows your name and email, but the notification and currency options are not saved.
- **Analytics.** The Analytics tab, activity feed and cost comparison show sample figures, not your data.
- **Currencies.** Each subscription keeps its own currency, but totals add the amounts as they are, without converting.
- **Planned:** renewal reminders by email, export to CSV, and a "mark as paid" action.

**Known issues:**

- The "add payment method" pop-up inside the subscription form can only add cards; PayPal and bank accounts are added on the Payment Methods page.
- Outside the subscription form, renewal dates are still read as UTC, so in time zones behind UTC (the Americas) a "due in N days" count on the dashboard can be one day off.
- `npm run lint` reports existing errors and warnings that have not been cleaned up yet.
- The landing page uses placeholder marketing copy: user counts, ratings, plans and some features that do not exist yet, such as reminders, bank sync, mobile apps and CSV export. It is labeled as demo content in the app.

## License

MIT. See [LICENSE](LICENSE).

---

Built by Dusan Cvetković. I build websites and small apps for businesses. [Hire me on Upwork](https://www.upwork.com/freelancers/~0179899f9004c4dd00).
