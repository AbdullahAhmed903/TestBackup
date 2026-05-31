-- ============================================================
-- 001_initial_schema.sql
-- Supabase Backup Test — Full Schema, Triggers & RLS Policies
-- ============================================================

-- ─────────────────────────────────────────────────────────────
-- 1. PROFILES TABLE
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.profiles (
  id            uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name     text,
  avatar_url    text,
  bio           text,
  website       text,
  plan          text NOT NULL DEFAULT 'free',
  department    text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.profiles IS 'Extended user profile data linked to auth.users';
COMMENT ON COLUMN public.profiles.plan IS 'Subscription plan: free | pro | enterprise';
COMMENT ON COLUMN public.profiles.department IS 'User department — test metadata field';

-- ─────────────────────────────────────────────────────────────
-- 2. AUTO-UPDATE updated_at
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ─────────────────────────────────────────────────────────────
-- 3. AUTO-CREATE PROFILE ON SIGNUP
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ─────────────────────────────────────────────────────────────
-- 4. ADMIN HELPER FUNCTION
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT COALESCE(
    (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin'
    OR
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin',
    false
  );
$$;

COMMENT ON FUNCTION public.is_admin() IS 'Returns true if the current JWT contains role=admin in user_metadata or app_metadata';

-- ─────────────────────────────────────────────────────────────
-- 5. RLS — PROFILES
-- ─────────────────────────────────────────────────────────────
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT
  USING (public.is_admin());

-- ─────────────────────────────────────────────────────────────
-- 6. RLS — NEWSLETTER_SUBSCRIBERS (table already exists)
-- ─────────────────────────────────────────────────────────────
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;

-- Anyone (anon) can subscribe
CREATE POLICY "Anyone can subscribe to newsletter"
  ON public.newsletter_subscribers FOR INSERT
  WITH CHECK (true);

-- Only admins can read subscriber list
CREATE POLICY "Admins can view newsletter subscribers"
  ON public.newsletter_subscribers FOR SELECT
  USING (public.is_admin());

-- Only admins can delete subscribers
CREATE POLICY "Admins can delete newsletter subscribers"
  ON public.newsletter_subscribers FOR DELETE
  USING (public.is_admin());

-- ─────────────────────────────────────────────────────────────
-- 7. RLS — CONTACT_SUBMISSIONS (table already exists)
-- ─────────────────────────────────────────────────────────────
ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;

-- Anyone can submit a contact form
CREATE POLICY "Anyone can submit contact form"
  ON public.contact_submissions FOR INSERT
  WITH CHECK (true);

-- Only admins can read submissions
CREATE POLICY "Admins can view contact submissions"
  ON public.contact_submissions FOR SELECT
  USING (public.is_admin());

-- Only admins can update (e.g., mark as resolved)
CREATE POLICY "Admins can update contact submissions"
  ON public.contact_submissions FOR UPDATE
  USING (public.is_admin());

-- ─────────────────────────────────────────────────────────────
-- 8. SEED — Sample profile plans (for testing backup metadata)
-- ─────────────────────────────────────────────────────────────
-- NOTE: Real profile rows are created automatically via the trigger.
-- This seed is just to illustrate plan/department diversity in backups.
-- Uncomment and replace UUIDs with real user IDs if you want test data:
--
-- INSERT INTO public.profiles (id, full_name, plan, department, bio)
-- VALUES
--   ('00000000-0000-0000-0000-000000000001', 'Alice Admin',  'enterprise', 'Engineering',  'Admin test user'),
--   ('00000000-0000-0000-0000-000000000002', 'Bob Free',     'free',       'Marketing',    'Free plan tester'),
--   ('00000000-0000-0000-0000-000000000003', 'Carol Pro',    'pro',        'Design',       'Pro plan tester')
-- ON CONFLICT (id) DO NOTHING;
