-- Row Level Security tests for group membership and shared subscriptions.
-- Run with: supabase test db   (needs `supabase start`)
--
-- Each block switches to the `authenticated` role with a JWT claims payload,
-- the same way Supabase evaluates requests that carry a user's access token.
BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET search_path = public, extensions;

SELECT plan(16);

-- Three test users. The on_auth_user_created trigger creates their profiles.
INSERT INTO auth.users (instance_id, id, aud, role, email, raw_user_meta_data, created_at, updated_at) VALUES
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'owner@test.local',    '{"full_name":"Owner"}',    now(), now()),
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'member@test.local',   '{"full_name":"Member"}',   now(), now()),
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'outsider@test.local', '{"full_name":"Outsider"}', now(), now());

-- ---------------------------------------------------------------
-- The owner creates a group (created_by is filled in by the database)
-- ---------------------------------------------------------------
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';

SELECT lives_ok(
  $$ INSERT INTO public.groups (id, name) VALUES ('bbbbbbbb-0000-4000-8000-000000000001', 'Test household') $$,
  'a signed-in user can create a group without sending created_by'
);
SELECT is(
  (SELECT created_by FROM public.groups WHERE id = 'bbbbbbbb-0000-4000-8000-000000000001'),
  'aaaaaaaa-0000-4000-8000-000000000001'::uuid,
  'created_by defaults to the signed-in user'
);
SELECT is(
  (SELECT count(*)::int FROM public.group_members
    WHERE group_id = 'bbbbbbbb-0000-4000-8000-000000000001' AND user_id = 'aaaaaaaa-0000-4000-8000-000000000001'),
  1,
  'the creator becomes a member automatically'
);
SELECT lives_ok(
  $$ INSERT INTO public.subscriptions (user_id, group_id, name, cost, billing_cycle, next_billing_date)
     VALUES ('aaaaaaaa-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000001', 'Shared streaming', 12.99, 'monthly', CURRENT_DATE + 5) $$,
  'the creator can add a shared subscription'
);

-- ---------------------------------------------------------------
-- An outsider cannot join, read or probe the group
-- ---------------------------------------------------------------
SET LOCAL request.jwt.claims = '{"sub":"aaaaaaaa-0000-4000-8000-000000000003","role":"authenticated"}';

SELECT throws_ok(
  $$ INSERT INTO public.group_members (group_id, user_id) VALUES ('bbbbbbbb-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000003') $$,
  '42501', NULL,
  'an outsider cannot add themselves to someone else''s group'
);
SELECT is(
  (SELECT count(*)::int FROM public.subscriptions WHERE group_id = 'bbbbbbbb-0000-4000-8000-000000000001'),
  0,
  'an outsider cannot read the group''s shared subscriptions'
);
SELECT is(
  (SELECT count(*)::int FROM public.groups WHERE id = 'bbbbbbbb-0000-4000-8000-000000000001'),
  0,
  'an outsider cannot see the group'
);
SELECT throws_ok(
  $$ SELECT public.invite_member_to_group('bbbbbbbb-0000-4000-8000-000000000001', 'outsider@test.local') $$,
  'P0001', 'Not authorized to invite members to this group',
  'an outsider cannot invite themselves through the invite function'
);
SELECT throws_ok(
  $$ SELECT public.invite_member_to_group('bbbbbbbb-0000-4000-8000-000000000001', 'nobody@test.local') $$,
  'P0001', 'Not authorized to invite members to this group',
  'the invite function does not reveal to outsiders whether an email has an account'
);
SELECT throws_ok(
  $$ INSERT INTO public.groups (name, created_by) VALUES ('Spoofed', 'aaaaaaaa-0000-4000-8000-000000000001') $$,
  '42501', NULL,
  'nobody can create a group in another user''s name'
);

-- ---------------------------------------------------------------
-- The owner invites a member
-- ---------------------------------------------------------------
SET LOCAL request.jwt.claims = '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';

SELECT lives_ok(
  $$ SELECT public.invite_member_to_group('bbbbbbbb-0000-4000-8000-000000000001', 'Member@Test.local') $$,
  'the creator can invite an existing user by email (case-insensitive)'
);

-- ---------------------------------------------------------------
-- The member can read shared data but cannot add other people
-- ---------------------------------------------------------------
SET LOCAL request.jwt.claims = '{"sub":"aaaaaaaa-0000-4000-8000-000000000002","role":"authenticated"}';

SELECT is(
  (SELECT count(*)::int FROM public.subscriptions WHERE group_id = 'bbbbbbbb-0000-4000-8000-000000000001'),
  1,
  'an invited member can read the group''s shared subscriptions'
);
SELECT throws_ok(
  $$ SELECT public.invite_member_to_group('bbbbbbbb-0000-4000-8000-000000000001', 'outsider@test.local') $$,
  'P0001', 'Not authorized to invite members to this group',
  'a member who is not the creator cannot invite others'
);
SELECT throws_ok(
  $$ INSERT INTO public.group_members (group_id, user_id) VALUES ('bbbbbbbb-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000003') $$,
  '42501', NULL,
  'a member cannot add other people directly'
);
SELECT lives_ok(
  $$ DELETE FROM public.group_members WHERE group_id = 'bbbbbbbb-0000-4000-8000-000000000001' AND user_id = 'aaaaaaaa-0000-4000-8000-000000000002' $$,
  'a member can leave the group'
);
SELECT is(
  (SELECT count(*)::int FROM public.subscriptions WHERE group_id = 'bbbbbbbb-0000-4000-8000-000000000001'),
  0,
  'after leaving, the shared subscriptions are no longer visible'
);

SELECT * FROM finish();
ROLLBACK;
