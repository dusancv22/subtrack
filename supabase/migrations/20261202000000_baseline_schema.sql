-- SubTrack baseline schema
--
-- One migration that builds the whole database on a fresh Supabase project.
-- It replaces the earlier migration history, which no longer applied in order
-- on an empty database (the users.id type changed from TEXT to UUID halfway
-- through) and did not contain the payment methods schema at all.
--
-- What it creates is the schema the frontend in src/ reads and writes:
--   tables     users, groups, group_members, subscriptions, payment_methods
--   functions  handle_new_user (auth trigger), complete_user_profile,
--              invite_member_to_group, archive_subscription, restore_subscription,
--              get_subscription_details, set_default_payment_method,
--              get_expiring_payment_methods, get_affected_subscriptions
--   RLS        enabled on every table
--
-- Access rules follow the last version of the old migrations. These things
-- differ on purpose:
--   * Policies that looked up another table's policies in a loop (groups <->
--     group_members) now call is_group_member() / is_group_creator(), so
--     Postgres no longer stops them with "infinite recursion detected".
--   * Nobody can add themselves to a group. Group membership only comes from
--     the group's creator: the add_group_creator_as_member trigger when a
--     group is created, invite_member_to_group(), or the creator's own
--     membership policy.
--   * archive_subscription / restore_subscription run with the caller's
--     rights, so RLS decides which rows they can touch.
--   * SECURITY DEFINER functions use an empty search_path and fully qualified
--     names.
-- Not carried over because the app never uses them: get_subscription_analytics,
-- get_upcoming_subscriptions, purge_old_archived_subscriptions, the
-- subscription_audit_log table and its trigger, and the active_subscriptions /
-- subscription_summary views.

BEGIN;

-- ------------------------------------------------------------------
-- Shared helpers
-- ------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ------------------------------------------------------------------
-- users: one profile row per Supabase Auth user
-- ------------------------------------------------------------------

CREATE TABLE public.users (
  id                 UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email              TEXT NOT NULL,
  first_name         TEXT,
  full_name          TEXT,
  preferred_currency TEXT NOT NULL DEFAULT 'USD',
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX idx_users_email ON public.users(email);

CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create the profile row when someone signs up. first_name / full_name stay
-- empty until the profile setup screen calls complete_user_profile().
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, first_name, preferred_currency)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'preferred_currency', 'USD')
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ------------------------------------------------------------------
-- groups and group_members
-- ------------------------------------------------------------------

CREATE TABLE public.groups (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  description TEXT,
  -- Defaults to the signed-in user, so the app does not have to send it; the
  -- insert policy still checks that it is really the caller.
  created_by  UUID NOT NULL DEFAULT auth.uid() REFERENCES public.users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_groups_created_by ON public.groups(created_by);

CREATE TRIGGER update_groups_updated_at
  BEFORE UPDATE ON public.groups
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.group_members (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id  UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id   UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (group_id, user_id)
);

CREATE INDEX idx_group_members_group_id ON public.group_members(group_id);
CREATE INDEX idx_group_members_user_id ON public.group_members(user_id);

-- Membership checks used by RLS policies. SECURITY DEFINER lets them read the
-- membership tables without re-entering those tables' own policies.
CREATE OR REPLACE FUNCTION public.is_group_member(p_group_id UUID)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = p_group_id AND user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_group_creator(p_group_id UUID)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.groups
    WHERE id = p_group_id AND created_by = auth.uid()
  );
$$;

-- Make the creator the first member of every new group. This is the only way a
-- user's own membership row is created; there is no self-insert policy.
CREATE OR REPLACE FUNCTION public.add_group_creator_as_member()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.group_members (group_id, user_id)
  VALUES (NEW.id, NEW.created_by)
  ON CONFLICT (group_id, user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_group_created
  AFTER INSERT ON public.groups
  FOR EACH ROW EXECUTE FUNCTION public.add_group_creator_as_member();

-- ------------------------------------------------------------------
-- payment_methods (only the last four digits of a card are ever stored)
-- ------------------------------------------------------------------

CREATE TYPE public.payment_method_type AS ENUM (
  'credit_card', 'debit_card', 'paypal', 'bank_account', 'crypto', 'other'
);

CREATE TABLE public.payment_methods (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL DEFAULT auth.uid() REFERENCES public.users(id) ON DELETE CASCADE,
  type             public.payment_method_type NOT NULL,
  name             TEXT NOT NULL,
  card_name        TEXT,
  last_four        TEXT CHECK (last_four IS NULL OR last_four ~ '^[0-9]{4}$'),
  card_type        TEXT,
  expiration_month INTEGER CHECK (expiration_month BETWEEN 1 AND 12),
  expiration_year  INTEGER CHECK (expiration_year BETWEEN 2000 AND 2100),
  paypal_email     TEXT,
  bank_name        TEXT,
  is_active        BOOLEAN NOT NULL DEFAULT true,
  is_default       BOOLEAN NOT NULL DEFAULT false,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT card_details_required CHECK (
    type NOT IN ('credit_card', 'debit_card')
    OR (last_four IS NOT NULL AND card_type IS NOT NULL
        AND expiration_month IS NOT NULL AND expiration_year IS NOT NULL)
  ),
  CONSTRAINT paypal_email_required CHECK (type <> 'paypal' OR paypal_email IS NOT NULL),
  CONSTRAINT bank_name_required CHECK (type <> 'bank_account' OR bank_name IS NOT NULL)
);

CREATE INDEX idx_payment_methods_user_id ON public.payment_methods(user_id);
CREATE INDEX idx_payment_methods_expiration ON public.payment_methods(expiration_year, expiration_month);
CREATE INDEX idx_payment_methods_type ON public.payment_methods(type);
CREATE INDEX idx_payment_methods_is_active ON public.payment_methods(is_active);
-- At most one default payment method per user
CREATE UNIQUE INDEX unique_default_per_user ON public.payment_methods(user_id) WHERE is_default;

CREATE TRIGGER update_payment_methods_updated_at
  BEFORE UPDATE ON public.payment_methods
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ------------------------------------------------------------------
-- subscriptions: group_id NULL = personal, otherwise shared with a group
-- ------------------------------------------------------------------

CREATE TYPE public.billing_cycle AS ENUM ('daily', 'weekly', 'monthly', 'yearly');

CREATE TABLE public.subscriptions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  group_id          UUID REFERENCES public.groups(id) ON DELETE CASCADE,
  name              TEXT NOT NULL,
  description       TEXT,
  cost              NUMERIC NOT NULL CHECK (cost > 0),
  currency          TEXT NOT NULL DEFAULT 'USD',
  billing_cycle     public.billing_cycle NOT NULL,
  next_billing_date DATE NOT NULL,
  category          TEXT,
  url               TEXT,
  is_active         BOOLEAN NOT NULL DEFAULT true,
  payment_method_id UUID REFERENCES public.payment_methods(id) ON DELETE SET NULL,
  created_by        UUID REFERENCES public.users(id) ON DELETE SET NULL,
  modified_by       UUID REFERENCES public.users(id) ON DELETE SET NULL,
  modified_at       TIMESTAMPTZ,
  archived_at       TIMESTAMPTZ,
  archived_by       UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX idx_subscriptions_group_id ON public.subscriptions(group_id);
CREATE INDEX idx_subscriptions_next_billing_date ON public.subscriptions(next_billing_date);
CREATE INDEX idx_subscriptions_is_active ON public.subscriptions(is_active);
CREATE INDEX idx_subscriptions_payment_method_id ON public.subscriptions(payment_method_id);
CREATE INDEX idx_subscriptions_created_by ON public.subscriptions(created_by);

CREATE TRIGGER update_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ------------------------------------------------------------------
-- Row Level Security
-- ------------------------------------------------------------------

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

-- users: each person sees and edits only their own profile
CREATE POLICY "Users can view own profile" ON public.users
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.users
  FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- groups: the creator has full access, members can read
CREATE POLICY "Users can create groups" ON public.groups
  FOR INSERT WITH CHECK (auth.uid() = created_by);
CREATE POLICY "Users can manage groups they created" ON public.groups
  FOR ALL USING (auth.uid() = created_by);
CREATE POLICY "Members can view groups they belong to" ON public.groups
  FOR SELECT USING (public.is_group_member(id));

-- group_members: people see and leave their own memberships; the group
-- creator sees and manages all memberships of the group. There is
-- deliberately no policy that lets users insert their own membership:
-- joining a group always goes through the creator.
CREATE POLICY "Users can view their own memberships" ON public.group_members
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can remove themselves from groups" ON public.group_members
  FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Group creators can view all group memberships" ON public.group_members
  FOR SELECT USING (public.is_group_creator(group_id));
CREATE POLICY "Group creators can manage group memberships" ON public.group_members
  FOR ALL USING (public.is_group_creator(group_id));

-- payment_methods: owners only, plus read access for members of a group
-- whose shared subscription uses the payment method
CREATE POLICY "Users can view own payment methods" ON public.payment_methods
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own payment methods" ON public.payment_methods
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own payment methods" ON public.payment_methods
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own payment methods" ON public.payment_methods
  FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Group members can view payment methods for group subscriptions" ON public.payment_methods
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.subscriptions s
      WHERE s.payment_method_id = payment_methods.id
        AND s.group_id IS NOT NULL
        AND public.is_group_member(s.group_id)
    )
  );

-- subscriptions: personal ones belong to their owner; shared ones are open
-- to the group creator and every member (flat permissions inside a group)
CREATE POLICY "Users can manage personal subscriptions" ON public.subscriptions
  FOR ALL USING (auth.uid() = user_id AND group_id IS NULL);
CREATE POLICY "Users can manage group subscriptions as creators" ON public.subscriptions
  FOR ALL USING (group_id IS NOT NULL AND public.is_group_creator(group_id));
CREATE POLICY "Users can manage group subscriptions as members" ON public.subscriptions
  FOR ALL USING (group_id IS NOT NULL AND public.is_group_member(group_id));

-- ------------------------------------------------------------------
-- Functions called by the app (supabase.rpc)
-- ------------------------------------------------------------------

-- Profile setup screen: set name and currency for the signed-in user
CREATE OR REPLACE FUNCTION public.complete_user_profile(
  p_first_name TEXT,
  p_full_name TEXT,
  p_preferred_currency TEXT DEFAULT 'USD'
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_result json;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  UPDATE public.users
  SET first_name = p_first_name,
      full_name = p_full_name,
      preferred_currency = p_preferred_currency,
      updated_at = now()
  WHERE id = v_user_id
  RETURNING json_build_object(
    'id', id, 'email', email, 'first_name', first_name,
    'full_name', full_name, 'preferred_currency', preferred_currency
  ) INTO v_result;

  IF v_result IS NULL THEN
    INSERT INTO public.users (id, email, first_name, full_name, preferred_currency)
    VALUES (v_user_id, auth.email(), p_first_name, p_full_name, p_preferred_currency)
    RETURNING json_build_object(
      'id', id, 'email', email, 'first_name', first_name,
      'full_name', full_name, 'preferred_currency', preferred_currency
    ) INTO v_result;
  END IF;

  RETURN v_result;
END;
$$;

-- Add an existing SubTrack user to a group by email (no email is sent).
-- Only the group's creator may do this. The permission check runs before the
-- email lookup, so other users cannot use it to find out who has an account.
CREATE OR REPLACE FUNCTION public.invite_member_to_group(
  group_id_param UUID,
  invited_user_email TEXT
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  invited_user_id UUID;
  requesting_user_id UUID := auth.uid();
BEGIN
  IF requesting_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.groups g
    WHERE g.id = group_id_param AND g.created_by = requesting_user_id
  ) THEN
    RAISE EXCEPTION 'Not authorized to invite members to this group';
  END IF;

  SELECT u.id INTO invited_user_id
  FROM public.users u
  WHERE lower(u.email) = lower(trim(invited_user_email));
  IF invited_user_id IS NULL THEN
    RAISE EXCEPTION 'User with email % not found', invited_user_email;
  END IF;

  INSERT INTO public.group_members (group_id, user_id)
  VALUES (group_id_param, invited_user_id)
  ON CONFLICT DO NOTHING;
END;
$$;

-- Soft delete and restore. These run with the caller's rights, so RLS limits
-- them to subscriptions the caller can already edit.
CREATE OR REPLACE FUNCTION public.archive_subscription(p_subscription_id UUID)
RETURNS json
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_result json;
BEGIN
  UPDATE public.subscriptions
  SET archived_at = now(), archived_by = auth.uid(), is_active = false
  WHERE id = p_subscription_id AND archived_at IS NULL
  RETURNING json_build_object('id', id, 'name', name, 'archived_at', archived_at)
  INTO v_result;

  IF v_result IS NULL THEN
    RAISE EXCEPTION 'Subscription not found or already archived';
  END IF;
  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.restore_subscription(p_subscription_id UUID)
RETURNS json
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_result json;
BEGIN
  UPDATE public.subscriptions
  SET archived_at = NULL, archived_by = NULL, is_active = true
  WHERE id = p_subscription_id AND archived_at IS NOT NULL
  RETURNING json_build_object('id', id, 'name', name, 'restored_at', now())
  INTO v_result;

  IF v_result IS NULL THEN
    RAISE EXCEPTION 'Subscription not found or not archived';
  END IF;
  RETURN v_result;
END;
$$;

-- One subscription with creator, last editor and group names. SECURITY DEFINER
-- so it can read those users' names; the WHERE clause does the access check.
CREATE OR REPLACE FUNCTION public.get_subscription_details(p_subscription_id UUID)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_result json;
BEGIN
  SELECT json_build_object(
    'id', s.id,
    'name', s.name,
    'description', s.description,
    'cost', s.cost,
    'currency', s.currency,
    'billing_cycle', s.billing_cycle,
    'next_billing_date', s.next_billing_date,
    'category', s.category,
    'is_active', s.is_active,
    'created_by', json_build_object('id', creator.id, 'full_name', creator.full_name, 'email', creator.email),
    'created_at', s.created_at,
    'modified_by', CASE WHEN modifier.id IS NOT NULL THEN
        json_build_object('id', modifier.id, 'full_name', modifier.full_name, 'email', modifier.email)
      END,
    'modified_at', s.modified_at,
    'group', CASE WHEN g.id IS NOT NULL THEN json_build_object('id', g.id, 'name', g.name) END,
    'is_personal', s.group_id IS NULL,
    'archived_at', s.archived_at
  ) INTO v_result
  FROM public.subscriptions s
  LEFT JOIN public.users creator ON s.created_by = creator.id
  LEFT JOIN public.users modifier ON s.modified_by = modifier.id
  LEFT JOIN public.groups g ON s.group_id = g.id
  WHERE s.id = p_subscription_id
    AND (
      (s.user_id = auth.uid() AND s.group_id IS NULL)
      OR (s.group_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.group_members gm
        WHERE gm.group_id = s.group_id AND gm.user_id = auth.uid()
      ))
    );

  IF v_result IS NULL THEN
    RAISE EXCEPTION 'Subscription not found or access denied';
  END IF;
  RETURN v_result;
END;
$$;

-- Make one payment method the caller's default and clear the flag on the rest
CREATE OR REPLACE FUNCTION public.set_default_payment_method(payment_method_uuid UUID)
RETURNS boolean
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.payment_methods
    WHERE id = payment_method_uuid AND user_id = auth.uid() AND is_active
  ) THEN
    RAISE EXCEPTION 'Payment method not found';
  END IF;

  UPDATE public.payment_methods SET is_default = false
  WHERE user_id = auth.uid() AND is_default AND id <> payment_method_uuid;

  UPDATE public.payment_methods SET is_default = true
  WHERE id = payment_method_uuid;

  RETURN true;
END;
$$;

-- Cards that expire within days_ahead days (already expired cards included),
-- with how many active subscriptions use each one
CREATE OR REPLACE FUNCTION public.get_expiring_payment_methods(days_ahead INTEGER DEFAULT 30)
RETURNS TABLE (
  id UUID,
  user_id UUID,
  type public.payment_method_type,
  name TEXT,
  card_name TEXT,
  last_four TEXT,
  card_type TEXT,
  expiration_month INTEGER,
  expiration_year INTEGER,
  paypal_email TEXT,
  bank_name TEXT,
  is_active BOOLEAN,
  is_default BOOLEAN,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  days_until_expiration INTEGER,
  subscriptions_count BIGINT
)
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT pm.id, pm.user_id, pm.type, pm.name, pm.card_name, pm.last_four, pm.card_type,
         pm.expiration_month, pm.expiration_year, pm.paypal_email, pm.bank_name,
         pm.is_active, pm.is_default, pm.created_at, pm.updated_at,
         -- a card is valid until the last day of its expiration month
         ((make_date(pm.expiration_year, pm.expiration_month, 1) + INTERVAL '1 month - 1 day')::date
           - CURRENT_DATE)::INTEGER AS days_until_expiration,
         (SELECT count(*) FROM public.subscriptions s
           WHERE s.payment_method_id = pm.id AND s.is_active) AS subscriptions_count
  FROM public.payment_methods pm
  WHERE pm.user_id = auth.uid()
    AND pm.is_active
    AND pm.type IN ('credit_card', 'debit_card')
    AND pm.expiration_year IS NOT NULL
    AND pm.expiration_month IS NOT NULL
    AND (make_date(pm.expiration_year, pm.expiration_month, 1) + INTERVAL '1 month - 1 day')::date
        <= CURRENT_DATE + days_ahead
  ORDER BY days_until_expiration;
$$;

-- Subscriptions that use a payment method (for the "affected subscriptions"
-- warning before a payment method is removed)
CREATE OR REPLACE FUNCTION public.get_affected_subscriptions(payment_method_uuid UUID)
RETURNS TABLE (
  id UUID,
  name TEXT,
  cost NUMERIC,
  currency TEXT,
  billing_cycle public.billing_cycle,
  next_billing_date DATE,
  is_active BOOLEAN,
  group_id UUID,
  group_name TEXT
)
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT s.id, s.name, s.cost, s.currency, s.billing_cycle, s.next_billing_date,
         s.is_active, s.group_id, g.name AS group_name
  FROM public.subscriptions s
  LEFT JOIN public.groups g ON g.id = s.group_id
  WHERE s.payment_method_id = payment_method_uuid
  ORDER BY s.next_billing_date;
$$;

COMMIT;
