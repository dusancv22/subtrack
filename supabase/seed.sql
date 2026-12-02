-- SubTrack demo data for local development
--
-- Loaded by `supabase db reset` (and the first `supabase start`) after the
-- migrations. Every person, card and price here is invented.
--
-- Demo sign-in (local only):
--   email:    demo@example.com
--   password: demo-password
--
-- Dates are relative to the day you reset the database, so the dashboard
-- always has upcoming renewals to show.

-- ------------------------------------------------------------------
-- Auth users. The on_auth_user_created trigger creates their profile rows.
-- ------------------------------------------------------------------
INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, phone_change, phone_change_token, reauthentication_token
)
VALUES
  ('00000000-0000-0000-0000-000000000000', '11111111-1111-4111-8111-111111111111',
   'authenticated', 'authenticated', 'demo@example.com',
   extensions.crypt('demo-password', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}',
   '{"first_name":"Alex","full_name":"Alex Demo"}',
   now(), now(), '', '', '', '', '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-4222-8222-222222222222',
   'authenticated', 'authenticated', 'sam@example.com',
   extensions.crypt('demo-password', extensions.gen_salt('bf')), now(),
   '{"provider":"email","providers":["email"]}',
   '{"first_name":"Sam","full_name":"Sam Sample"}',
   now(), now(), '', '', '', '', '', '', '', '');

INSERT INTO auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
SELECT gen_random_uuid(), u.id, u.id::text,
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       'email', now(), now(), now()
FROM auth.users u
WHERE u.id IN ('11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222');

-- ------------------------------------------------------------------
-- A shared "Household" group: Alex created it, both are members
-- ------------------------------------------------------------------
INSERT INTO public.groups (id, name, description, created_by) VALUES
  ('33333333-3333-4333-8333-333333333333', 'Household',
   'Bills Alex and Sam split at home', '11111111-1111-4111-8111-111111111111');

-- The on_group_created trigger already made Alex a member; add Sam.
INSERT INTO public.group_members (group_id, user_id) VALUES
  ('33333333-3333-4333-8333-333333333333', '22222222-2222-4222-8222-222222222222');

-- ------------------------------------------------------------------
-- Alex's payment methods (last four digits only, all invented)
-- ------------------------------------------------------------------
INSERT INTO public.payment_methods
  (id, user_id, type, name, card_name, last_four, card_type, expiration_month, expiration_year, paypal_email, is_default)
VALUES
  ('44444444-4444-4444-8444-444444444441', '11111111-1111-4111-8111-111111111111',
   'credit_card', 'Personal Visa', 'Alex Demo', '4242', 'Visa',
   12, EXTRACT(YEAR FROM CURRENT_DATE)::int + 2, NULL, true),
  -- expires at the end of next month, so the "expiring soon" warning has something to show
  ('44444444-4444-4444-8444-444444444442', '11111111-1111-4111-8111-111111111111',
   'credit_card', 'Shared Mastercard', 'Alex Demo', '5100', 'Mastercard',
   EXTRACT(MONTH FROM CURRENT_DATE + INTERVAL '1 month')::int,
   EXTRACT(YEAR FROM CURRENT_DATE + INTERVAL '1 month')::int, NULL, false),
  ('44444444-4444-4444-8444-444444444443', '11111111-1111-4111-8111-111111111111',
   'paypal', 'PayPal', NULL, NULL, NULL, NULL, NULL, 'demo@example.com', false);

-- ------------------------------------------------------------------
-- Alex's personal subscriptions
-- ------------------------------------------------------------------
INSERT INTO public.subscriptions
  (user_id, created_by, name, cost, currency, billing_cycle, next_billing_date, category, payment_method_id)
VALUES
  ('11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111',
   'Netflix', 15.49, 'USD', 'monthly', CURRENT_DATE + 2, 'Entertainment', '44444444-4444-4444-8444-444444444441'),
  ('11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111',
   'Spotify', 11.99, 'USD', 'monthly', CURRENT_DATE + 5, 'Entertainment', '44444444-4444-4444-8444-444444444443'),
  ('11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111',
   'iCloud+', 2.99, 'USD', 'monthly', CURRENT_DATE + 9, 'Utilities', '44444444-4444-4444-8444-444444444441'),
  ('11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111',
   'Adobe Creative Cloud', 59.99, 'USD', 'monthly', CURRENT_DATE + 12, 'Productivity', '44444444-4444-4444-8444-444444444441'),
  ('11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111',
   'GitHub Pro', 4.00, 'USD', 'monthly', CURRENT_DATE + 21, 'Development', '44444444-4444-4444-8444-444444444441'),
  ('11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111',
   'Gym membership', 39.00, 'USD', 'monthly', CURRENT_DATE + 26, 'Health', NULL),
  ('11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111',
   'Notion Plus', 120.00, 'USD', 'yearly', CURRENT_DATE + 74, 'Productivity', '44444444-4444-4444-8444-444444444441'),
  ('11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111',
   '1Password', 35.88, 'USD', 'yearly', CURRENT_DATE + 160, 'Utilities', '44444444-4444-4444-8444-444444444443');

-- ------------------------------------------------------------------
-- Household (joint) subscriptions
-- ------------------------------------------------------------------
INSERT INTO public.subscriptions
  (user_id, created_by, group_id, name, cost, currency, billing_cycle, next_billing_date, category, payment_method_id)
VALUES
  ('11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333',
   'Disney+', 13.99, 'USD', 'monthly', CURRENT_DATE + 4, 'Entertainment', '44444444-4444-4444-8444-444444444442'),
  ('22222222-2222-4222-8222-222222222222', '22222222-2222-4222-8222-222222222222', '33333333-3333-4333-8333-333333333333',
   'Home internet', 65.00, 'USD', 'monthly', CURRENT_DATE + 10, 'Utilities', NULL),
  ('11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333',
   'YouTube Premium Family', 22.99, 'USD', 'monthly', CURRENT_DATE + 17, 'Entertainment', '44444444-4444-4444-8444-444444444442'),
  ('22222222-2222-4222-8222-222222222222', '22222222-2222-4222-8222-222222222222', '33333333-3333-4333-8333-333333333333',
   'Warehouse club membership', 65.00, 'USD', 'yearly', CURRENT_DATE + 200, 'Shopping', NULL);
