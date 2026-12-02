# SubTrack test accounts (local only)

`supabase db reset` (and the first `supabase start`) loads [`supabase/seed.sql`](../../supabase/seed.sql), which creates two invented accounts in your local Supabase:

| Account | Email | Password | Notes |
|---|---|---|---|
| Alex Demo | `demo@example.com` | `demo-password` | Main demo account: personal subscriptions, payment methods, creator of the "Household" group |
| Sam Sample | `sam@example.com` | `demo-password` | Second member of the "Household" group |

Both profiles are complete, so signing in goes straight to the dashboard.

## Creating your own test account

Local Supabase does not require email confirmation (`enable_confirmations = false` in `supabase/config.toml`), so you can also use the sign-up page:

1. Open <http://localhost:3000/sign-up> and create an account with any email and a password of at least 6 characters.
2. After the confirmation message you are sent to the sign-in page. Sign in with the same details.
3. Fill in the profile setup screen (first name, full name, currency). You land on an empty dashboard.

These accounts only exist in your local database. They are removed by the next `supabase db reset`.
