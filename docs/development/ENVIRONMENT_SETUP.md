# Environment Setup Guide

This guide explains the environment variables SubTrack reads and how to fill them in for local development and for a deployed build.

## Quick start (local Supabase)

1. Copy the example file:
   ```bash
   cp .env.example .env
   ```
2. Start the local Supabase services (needs Docker):
   ```bash
   supabase start
   ```
3. Copy the `API URL` and `anon key` that `supabase start` prints into `.env`. Run `supabase status` to see them again later.

## Variables

| Variable | Required | Used by | What it is |
|---|---|---|---|
| `VITE_SUPABASE_URL` | Yes | the app (`src/constants/index.ts`, `src/services/supabase.ts`) | Supabase API URL. Local default: `http://127.0.0.1:54321` |
| `VITE_SUPABASE_ANON_KEY` | Yes | the app | Supabase anon (public) key. Safe in the browser because Row Level Security protects the data |
| `VITE_APP_URL` | Production only | `scripts/validate-env.js` | Public HTTPS address of the deployed app |
| `VITE_CSP_ENABLED` | No | `vite.config.ts` | `true` adds a Content-Security-Policy header to the Vite server in production/staging mode |

Authentication uses Supabase Auth with email and password. There are no separate authentication keys to configure.

If either Supabase variable is missing, the app stops at start-up with `Missing Supabase environment variables`.

## Hosted Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. Apply the migrations in `supabase/migrations/` (for example with `supabase link` and `supabase db push`).
3. In **Project Settings > API**, copy the **Project URL** and the **anon public** key into your environment.

## Environment files

| File | In git? | Purpose |
|---|---|---|
| `.env.example` | Yes | The template. Placeholders only |
| `.env` | No | Your local values |
| `.env.*` (for example `.env.production`) | No | Values for other Vite modes |

## Security notes

- Never commit real keys. Only `.env.example` is tracked; every other `.env*` file is ignored.
- Never put the Supabase `service_role` key in a `VITE_` variable: those are bundled into the browser code, and the service role bypasses Row Level Security.
- If a key is ever committed by mistake, rotate it in the Supabase dashboard.

## Further reading

- [Supabase local development](https://supabase.com/docs/guides/local-development)
- [Supabase Auth](https://supabase.com/docs/guides/auth)
- [Vite environment variables](https://vitejs.dev/guide/env-and-mode.html)
