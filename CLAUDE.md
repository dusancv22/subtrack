# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

SubTrack is a subscription tracking web application for managing personal and joint (group) recurring subscriptions. The core app works: dashboard totals and upcoming renewals, personal and joint subscription lists with create/edit/delete, payment methods and a groups overview. Group management, settings and some dashboard widgets are still in progress (see "Current Status").

**Tech Stack**: React + TypeScript + Vite + Tailwind CSS + shadcn/ui + TanStack Query + Supabase

## Development Commands

**Supabase (Local Development)**:
- `supabase start` - Start local Supabase services (API: 54321, DB: 54372, Studio: 54323). The first start applies the migration and `supabase/seed.sql`.
- `supabase db reset` - Rebuild the local database from the migration and reload the demo data
- `supabase status -o env` - Show the local `API_URL` and `ANON_KEY` for `.env`

Demo sign-in after a reset: `demo@example.com` / `demo-password`.

**Application**:
- `npm run dev` - Start Vite dev server (port 3000)
- `npm run build` - Validate env vars, type-check and build to `dist/`
- `npm run typecheck` - TypeScript type checking (includes test files)
- `npm run lint` - ESLint checking (has existing errors that are not cleaned up yet)

Don't run a new dev server if one is already running. Always check if there's a running dev server already and use that running server.

**Testing**:
- `npx vitest run` - Run all Vitest tests once (`npm test` starts watch mode)
- `npm run test:integration` - Payment methods integration suite (real hooks and services, MSW instead of the database)
- `supabase test db` - pgTAP Row Level Security tests in `supabase/tests/` (needs `supabase start`)
- No Playwright end-to-end tests exist yet (`npm run test:e2e` has no test folder)

## Architecture Insights

### Multi-Context Subscription Model
The core architecture revolves around context-switching between personal and group subscriptions:
- Personal subscriptions: `group_id = NULL`
- Joint subscriptions: `group_id` references shared group
- UI and state management handle switching between the two contexts (tabs on the Subscriptions page)

### Database-First Design
The whole schema lives in one migration, `supabase/migrations/20261202000000_baseline_schema.sql`, with Row Level Security on every table:
- Users can only access their own data OR data from groups they're members of
- Flat permission model within groups (no admin/member distinction)
- Group membership managed via `group_members` junction table
- Cross-table policy checks go through `is_group_member()` / `is_group_creator()` (SECURITY DEFINER, empty search_path) to avoid recursive policies
- Nobody can insert their own membership: the `on_group_created` trigger adds the creator, and only the creator can add others (invite RPC or the creator's membership policy)
- `groups.created_by` defaults to `auth.uid()`; the insert policy still checks it

### State Management Pattern
TanStack React Query v5:
- Per-hook `staleTime` between 30 seconds and 15 minutes
- Domain-specific hooks: `useAuth` (`use-auth.ts`), `useSubscriptions`, `useGroups`, `useDashboard`, `usePaymentMethods`
- All Supabase operations encapsulated in `src/services/` layer

### Key RLS Security Patterns
- `invite_member_to_group` RPC lets the group creator add an existing user by email (no email is sent); it checks permission before looking up the email
- Row-level policies enforce data isolation between personal/group contexts
- Equal CRUD permissions for all group members on group subscriptions

## Project Structure & Conventions

**Directory Structure**:
```
src/
├── components/
│   ├── ui/              # Base Shadcn UI components
│   ├── auth/            # Authentication components
│   ├── dashboard/       # Dashboard feature components
│   ├── subscriptions/   # Subscription management
│   ├── payment-methods/ # Payment method management
│   ├── groups/          # Group management
│   └── landing/         # Public landing page sections
├── pages/          # Top-level page components
├── hooks/          # Domain-specific React Query hooks
├── services/       # Supabase client operations layer
├── lib/            # Supabase auth helpers, utilities
├── utils/          # Formatters, validators
├── types/          # TypeScript definitions
└── constants/      # Application constants
```

**Naming Conventions**:
- Components: `PascalCase`
- Hooks: `useCamelCase`
- Files: `kebab-case`
- Service functions encapsulate all Supabase operations

## Environment Setup

Required environment variables (see `.env.example`):
- `VITE_SUPABASE_URL` - Supabase project API URL
- `VITE_SUPABASE_ANON_KEY` - Anonymous public key

Local Supabase project ID: "SubTrack"

## UI/UX Implementation Guidelines

**Design Principles**:
- Mobile-first responsive design with Tailwind CSS breakpoints
- Primary sidebar navigation + main content area layout
- Tabbed interfaces for subscription management
- Skeleton screens for loading states, spinners for actions

**Visual Indicators**:
- Clear badges/icons to distinguish joint vs personal subscriptions
- Color-coded warnings for subscriptions due within 7 days
- Toast notifications for user feedback and errors

**Error Handling**:
- TanStack Query manages server-state errors
- Global error handler with toast fallbacks
- Component-specific error UI where needed

## Key Feature Modules

**Dashboard**: Summary cards (monthly/yearly totals), upcoming subscriptions list with due date warnings
**Subscription Management**: Tabbed interface (My Subscriptions / Joint Subscriptions) with CRUD forms
**Payment Methods**: Cards (last four digits only), PayPal and bank accounts, default method, expiry warnings
**Group Management**: Create groups, add existing users from the group card's menu (creator only), groups overview with totals

## Current Status

**Works**: Supabase Auth sign-up/sign-in and profile setup, dashboard totals and upcoming renewals, personal and joint subscription CRUD, payment methods, creating groups and adding members, groups overview, responsive layout. `npm run build`, `npm run typecheck`, all 307 Vitest tests and the 16 `supabase test db` checks pass.

**In progress / known gaps**:
- Group details dialog: no tab triggers yet, so the member list, removing members and group settings can't be reached
- Dates outside the subscription form (for example "due in N days" on the dashboard) are parsed as UTC, so they can be off by a day in time zones behind UTC
- Settings page is display-only
- Dashboard Analytics tab, activity feed and cost comparison use sample data
- Totals add amounts across currencies without conversion
- The inline "add payment method" modal can only create cards (no PayPal email or bank name fields)
- ESLint reports existing errors and warnings
