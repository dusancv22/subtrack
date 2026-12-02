# SubTrack database schema

The whole schema is defined in one migration: [`migrations/20261202000000_baseline_schema.sql`](migrations/20261202000000_baseline_schema.sql). This page summarizes it; the SQL file is the source of truth.

## Tables

| Table | What it holds | Key columns |
|---|---|---|
| `users` | One profile per Supabase Auth user, created by the `on_auth_user_created` trigger | `id` (= `auth.users.id`), `email`, `first_name`, `full_name`, `preferred_currency` |
| `groups` | Shared groups, such as a household | `name`, `description`, `created_by` |
| `group_members` | Who belongs to which group | `group_id`, `user_id`, `joined_at` (unique per group and user) |
| `subscriptions` | Personal (`group_id` is NULL) and shared subscriptions | `name`, `cost`, `currency`, `billing_cycle` (daily, weekly, monthly, yearly), `next_billing_date`, `category`, `payment_method_id`, `is_active`, `created_by` |
| `payment_methods` | Cards (last four digits only), PayPal, bank accounts | `type`, `name`, `last_four`, `card_type`, `expiration_month`, `expiration_year`, `is_default` (at most one per user) |

Deleting a subscription in the app sets `is_active = false` rather than removing the row.

## Row Level Security

RLS is enabled on every table.

- **users**: you can read and update only your own profile.
- **groups**: the creator has full access; members can read the group.
- **group_members**: you can see and remove your own memberships; the group creator can see and manage all memberships of the group. Nobody can add themselves to a group: the `on_group_created` trigger makes the creator the first member, and after that only the creator can add people.
- **subscriptions**: personal subscriptions belong to their owner; shared subscriptions can be read and changed by the group creator and every member.
- **payment_methods**: owners have full access; members of a group can read a payment method that one of the group's subscriptions uses.

Policies that need to look at another table's membership call `is_group_member()` or `is_group_creator()`. These are `SECURITY DEFINER` functions, so the policies do not trigger each other in a loop. All `SECURITY DEFINER` functions use an empty `search_path` and fully qualified names.

`groups.created_by` defaults to the signed-in user, and the insert policy checks that it really is the caller.

The policies are tested in [`tests/group_membership_test.sql`](tests/group_membership_test.sql) (`supabase test db`).

## Functions called by the app

| Function | Purpose |
|---|---|
| `complete_user_profile` | Saves name and currency from the profile setup screen |
| `invite_member_to_group` | Lets the group's creator add an existing user by email (no email is sent) |
| `archive_subscription`, `restore_subscription` | Soft delete and restore, limited by RLS |
| `get_subscription_details` | One subscription with creator, editor and group names |
| `set_default_payment_method` | Makes one payment method the default |
| `get_expiring_payment_methods` | Cards that expire within a number of days |
| `get_affected_subscriptions` | Subscriptions that use a given payment method |

## Demo data

[`seed.sql`](seed.sql) creates two invented users (sign in as `demo@example.com` / `demo-password`), a "Household" group, three payment methods and twelve subscriptions with renewal dates relative to the day of the reset.
