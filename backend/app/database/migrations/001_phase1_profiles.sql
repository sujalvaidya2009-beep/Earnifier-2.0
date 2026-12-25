-- Earnifier 2.0 — Phase 1 Database Migration
-- Run this in Supabase Dashboard -> SQL Editor.
-- Creates:
--   1. public.profiles (linked 1:1 with auth.users)
--   2. public.farmer_locations (private user locations)
-- Enforces:
--   - Strict Row Level Security (RLS)
--   - Public sign-up can ONLY pick 'farmer', 'buyer', or 'supplier' (NEVER 'admin')
--   - Suppliers start with is_approved = false until an Admin approves them
--   - Users cannot escalate their own role or approval status

-- Enable pgcrypto for gen_random_uuid() if not already enabled
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '' CHECK (char_length(full_name) <= 120),
  phone text CHECK (phone IS NULL OR char_length(phone) <= 20),
  role text NOT NULL DEFAULT 'farmer' CHECK (role IN ('farmer', 'buyer', 'supplier', 'admin')),
  preferred_language text NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'hi', 'mr')),
  state text CHECK (state IS NULL OR char_length(state) <= 80),
  district text CHECK (district IS NULL OR char_length(district) <= 80),
  village text CHECK (village IS NULL OR char_length(village) <= 100),
  is_approved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Farmer locations table
CREATE TABLE IF NOT EXISTS public.farmer_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label text NOT NULL CHECK (char_length(label) BETWEEN 1 AND 80),
  state text NOT NULL CHECK (char_length(state) BETWEEN 1 AND 80),
  district text NOT NULL CHECK (char_length(district) BETWEEN 1 AND 80),
  village text CHECK (village IS NULL OR char_length(village) <= 100),
  pincode text CHECK (pincode IS NULL OR pincode ~ '^[1-9][0-9]{5}$'),
  latitude double precision CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90)),
  longitude double precision CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180)),
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_farmer_locations_user_id ON public.farmer_locations(user_id);

-- 3. Auto-update updated_at column
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_farmer_locations_updated_at ON public.farmer_locations;
CREATE TRIGGER trg_farmer_locations_updated_at
  BEFORE UPDATE ON public.farmer_locations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 4. Safe Admin check helper (SECURITY DEFINER avoids recursive RLS lookup)
CREATE OR REPLACE FUNCTION public.is_admin(check_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = check_user_id
      AND role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated;

-- 5. Automatically create a profile when a user signs up
--    Strictly blocks 'admin' or any unknown role during public sign-up.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role text;
  requested_lang text;
  initial_name text;
  initial_approved boolean;
BEGIN
  requested_role := lower(coalesce(nullif(trim(NEW.raw_user_meta_data ->> 'role'), ''), 'farmer'));

  IF requested_role NOT IN ('farmer', 'buyer', 'supplier') THEN
    RAISE EXCEPTION 'Invalid role for public sign-up. Allowed roles: farmer, buyer, supplier.';
  END IF;

  requested_lang := lower(coalesce(nullif(trim(NEW.raw_user_meta_data ->> 'preferred_language'), ''), 'en'));
  IF requested_lang NOT IN ('en', 'hi', 'mr') THEN
    requested_lang := 'en';
  END IF;

  initial_name := left(coalesce(trim(NEW.raw_user_meta_data ->> 'full_name'), ''), 120);

  -- Suppliers MUST be approved by an Admin before managing products/orders.
  initial_approved := (requested_role <> 'supplier');

  INSERT INTO public.profiles (id, full_name, role, preferred_language, is_approved)
  VALUES (NEW.id, initial_name, requested_role, requested_lang, initial_approved);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 6. Prevent non-admin users from escalating their own role or approval status
CREATE OR REPLACE FUNCTION public.prevent_privilege_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (NEW.id IS DISTINCT FROM OLD.id) THEN
    RAISE EXCEPTION 'Cannot change profile id.';
  END IF;

  IF (NEW.role IS DISTINCT FROM OLD.role OR NEW.is_approved IS DISTINCT FROM OLD.is_approved) THEN
    IF current_user NOT IN ('postgres', 'supabase_admin')
       AND coalesce(auth.role(), '') <> 'service_role'
       AND NOT public.is_admin(auth.uid()) THEN
      RAISE EXCEPTION 'Only an Admin can modify role or approval status.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_prevent_escalation ON public.profiles;
CREATE TRIGGER trg_profiles_prevent_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_privilege_escalation();

-- 7. Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.farmer_locations ENABLE ROW LEVEL SECURITY;

-- Profiles RLS policies
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = id OR public.is_admin(auth.uid()));

-- Intentionally NO public INSERT/DELETE policy on profiles (managed by auth.users trigger + cascade).

-- Farmer Locations RLS policies
DROP POLICY IF EXISTS "Users can view own locations" ON public.farmer_locations;
CREATE POLICY "Users can view own locations"
  ON public.farmer_locations FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Users can insert own locations" ON public.farmer_locations;
CREATE POLICY "Users can insert own locations"
  ON public.farmer_locations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own locations" ON public.farmer_locations;
CREATE POLICY "Users can update own locations"
  ON public.farmer_locations FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own locations" ON public.farmer_locations;
CREATE POLICY "Users can delete own locations"
  ON public.farmer_locations FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- To promote an account to Admin manually (never via public sign-up):
-- UPDATE public.profiles SET role = 'admin', is_approved = true WHERE id = '<user-uuid>';
