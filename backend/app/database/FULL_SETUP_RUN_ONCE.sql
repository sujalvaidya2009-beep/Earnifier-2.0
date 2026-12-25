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


-- Earnifier 2.0 — Phases 2 to 6 Full Database Migration
-- Run this in Supabase Dashboard -> SQL Editor AFTER 001_phase1_profiles.sql.
-- Creates all remaining tables with strict Row Level Security (RLS):
--   crop_predictions, disease_scans, price_predictions, fertilizer_predictions,
--   suppliers, products, produce_listings, cart_items, orders, order_items, chat_messages.
-- Checkout is Cash on Delivery (COD) ONLY. Includes atomic stock-protection function.

-- 1. AI Prediction History Tables (private per user)
CREATE TABLE IF NOT EXISTS public.crop_predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nitrogen double precision NOT NULL,
  phosphorus double precision NOT NULL,
  potassium double precision NOT NULL,
  temperature double precision NOT NULL,
  humidity double precision NOT NULL,
  ph double precision NOT NULL CHECK (ph >= 0 AND ph <= 14),
  rainfall double precision NOT NULL CHECK (rainfall >= 0),
  top_predictions jsonb NOT NULL,
  model_version text NOT NULL DEFAULT 'rf-v1',
  explanation text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_crop_predictions_user ON public.crop_predictions(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.disease_scans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  storage_path text,
  crop_name text,
  predicted_label text NOT NULL,
  confidence double precision CHECK (confidence IS NULL OR (confidence >= 0 AND confidence <= 1)),
  status text NOT NULL CHECK (status IN ('accepted', 'rejected_blurry', 'rejected_non_leaf', 'rejected_low_confidence', 'model_pending')),
  rejection_reason text,
  model_version text NOT NULL DEFAULT 'mobilenetv2-pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_disease_scans_user ON public.disease_scans(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.price_predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  crop text NOT NULL,
  market text NOT NULL,
  forecast_date date NOT NULL,
  predicted_price double precision,
  baseline_price double precision,
  currency text NOT NULL DEFAULT 'INR',
  unit text NOT NULL DEFAULT 'quintal',
  model_version text NOT NULL DEFAULT 'rf-price-v1',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_price_predictions_user ON public.price_predictions(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.fertilizer_predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  inputs jsonb NOT NULL,
  recommended_category text NOT NULL,
  reason text NOT NULL DEFAULT '',
  disclaimer text NOT NULL DEFAULT 'Confirm with a soil test and local agriculture expert.',
  model_version text NOT NULL DEFAULT 'dt-fert-v1',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_fertilizer_predictions_user ON public.fertilizer_predictions(user_id, created_at DESC);

-- 2. Suppliers (requires Admin approval before products are visible or orderable)
CREATE TABLE IF NOT EXISTS public.suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  business_name text NOT NULL CHECK (char_length(business_name) BETWEEN 2 AND 120),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1000),
  categories text[] NOT NULL DEFAULT '{}',
  state text NOT NULL CHECK (char_length(state) BETWEEN 1 AND 80),
  district text NOT NULL CHECK (char_length(district) BETWEEN 1 AND 80),
  address text CHECK (address IS NULL OR char_length(address) <= 250),
  contact_phone text CHECK (contact_phone IS NULL OR char_length(contact_phone) <= 20),
  contact_email text CHECK (contact_email IS NULL OR char_length(contact_email) <= 120),
  is_approved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_suppliers_district ON public.suppliers(state, district);

DROP TRIGGER IF EXISTS trg_suppliers_updated_at ON public.suppliers;
CREATE TRIGGER trg_suppliers_updated_at
  BEFORE UPDATE ON public.suppliers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Prevent suppliers from self-approving
CREATE OR REPLACE FUNCTION public.prevent_supplier_self_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (NEW.is_approved IS DISTINCT FROM OLD.is_approved) THEN
    IF current_user NOT IN ('postgres', 'supabase_admin')
       AND coalesce(auth.role(), '') <> 'service_role'
       AND NOT public.is_admin(auth.uid()) THEN
      RAISE EXCEPTION 'Only an Admin can change supplier approval status.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_suppliers_no_self_approve ON public.suppliers;
CREATE TRIGGER trg_suppliers_no_self_approve
  BEFORE UPDATE ON public.suppliers FOR EACH ROW EXECUTE FUNCTION public.prevent_supplier_self_approval();

-- 3. Input Marketplace Products (owned by approved suppliers)
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id uuid NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 140),
  category text NOT NULL CHECK (category IN ('seeds', 'fertilizers', 'equipment', 'irrigation', 'organic', 'tools')),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
  price_inr numeric(12, 2) NOT NULL CHECK (price_inr > 0),
  unit text NOT NULL DEFAULT 'unit' CHECK (char_length(unit) BETWEEN 1 AND 30),
  stock_qty integer NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  image_url text,
  is_active boolean NOT NULL DEFAULT true,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category, is_active);

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Produce Marketplace Listings (farmers sell their own produce)
CREATE TABLE IF NOT EXISTS public.produce_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  crop_name text NOT NULL CHECK (char_length(crop_name) BETWEEN 2 AND 80),
  quantity numeric(12, 2) NOT NULL CHECK (quantity > 0),
  unit text NOT NULL CHECK (unit IN ('kg', 'quintal', 'ton', 'crate', 'bag')),
  asking_price_inr numeric(12, 2) NOT NULL CHECK (asking_price_inr > 0),
  state text NOT NULL CHECK (char_length(state) BETWEEN 1 AND 80),
  district text NOT NULL CHECK (char_length(district) BETWEEN 1 AND 80),
  harvest_date date,
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
  ai_draft_used boolean NOT NULL DEFAULT false,
  photo_urls text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'active', 'paused', 'sold', 'removed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_produce_crop_status ON public.produce_listings(status, crop_name);

DROP TRIGGER IF EXISTS trg_produce_updated_at ON public.produce_listings;
CREATE TRIGGER trg_produce_updated_at
  BEFORE UPDATE ON public.produce_listings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. Cart Items (private per user)
CREATE TABLE IF NOT EXISTS public.cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity integer NOT NULL CHECK (quantity > 0 AND quantity <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);

-- 6. Orders & Order Items (COD only)
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  seller_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  order_type text NOT NULL CHECK (order_type IN ('input', 'produce')),
  payment_method text NOT NULL DEFAULT 'cod' CHECK (payment_method = 'cod'),
  status text NOT NULL DEFAULT 'placed' CHECK (status IN ('placed', 'accepted', 'rejected', 'delivered', 'cancelled')),
  total_inr numeric(12, 2) NOT NULL CHECK (total_inr >= 0),
  delivery_name text NOT NULL CHECK (char_length(delivery_name) BETWEEN 1 AND 120),
  delivery_phone text NOT NULL CHECK (char_length(delivery_phone) BETWEEN 7 AND 20),
  delivery_address text NOT NULL CHECK (char_length(delivery_address) BETWEEN 5 AND 400),
  notes text CHECK (notes IS NULL OR char_length(notes) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_orders_buyer ON public.orders(buyer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_seller ON public.orders(seller_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  produce_listing_id uuid REFERENCES public.produce_listings(id) ON DELETE SET NULL,
  item_name text NOT NULL,
  quantity numeric(12, 2) NOT NULL CHECK (quantity > 0),
  unit_price_inr numeric(12, 2) NOT NULL CHECK (unit_price_inr >= 0),
  line_total_inr numeric(12, 2) NOT NULL CHECK (line_total_inr >= 0)
);

-- 7. AI Assistant Chat Messages (private per user)
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  language text NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'hi', 'mr')),
  content text NOT NULL CHECK (char_length(content) BETWEEN 1 AND 4000),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_chat_messages_user ON public.chat_messages(user_id, created_at ASC);

-- 8. Atomic stock-safe COD checkout function for input products
CREATE OR REPLACE FUNCTION public.place_input_order_cod(
  p_product_id uuid,
  p_quantity integer,
  p_delivery_name text,
  p_delivery_phone text,
  p_delivery_address text,
  p_notes text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_product record;
  v_order_id uuid;
  v_total numeric(12, 2);
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;
  IF p_quantity IS NULL OR p_quantity <= 0 OR p_quantity > 1000 THEN
    RAISE EXCEPTION 'Invalid quantity.';
  END IF;

  -- Lock the product row to prevent overselling under concurrent orders
  SELECT p.*, s.owner_id AS supplier_owner_id, s.is_approved AS supplier_approved
  INTO v_product
  FROM public.products p
  JOIN public.suppliers s ON s.id = p.supplier_id
  WHERE p.id = p_product_id
  FOR UPDATE OF p;

  IF NOT FOUND OR NOT v_product.is_active OR NOT v_product.supplier_approved THEN
    RAISE EXCEPTION 'Product is unavailable.';
  END IF;

  IF v_product.stock_qty < p_quantity THEN
    RAISE EXCEPTION 'Insufficient stock. Available: %', v_product.stock_qty;
  END IF;

  UPDATE public.products
  SET stock_qty = stock_qty - p_quantity
  WHERE id = p_product_id;

  v_total := v_product.price_inr * p_quantity;

  INSERT INTO public.orders (
    buyer_id, seller_id, order_type, payment_method, status, total_inr,
    delivery_name, delivery_phone, delivery_address, notes
  )
  VALUES (
    v_user_id, v_product.supplier_owner_id, 'input', 'cod', 'placed', v_total,
    p_delivery_name, p_delivery_phone, p_delivery_address, p_notes
  )
  RETURNING id INTO v_order_id;

  INSERT INTO public.order_items (
    order_id, product_id, item_name, quantity, unit_price_inr, line_total_inr
  )
  VALUES (
    v_order_id, p_product_id, v_product.name, p_quantity, v_product.price_inr, v_total
  );

  RETURN v_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.place_input_order_cod(uuid, integer, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_input_order_cod(uuid, integer, text, text, text, text) TO authenticated;

-- 9. Enable RLS on all tables
ALTER TABLE public.crop_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disease_scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.price_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fertilizer_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.produce_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

-- Private AI & chat tables: strict owner-only access
CREATE POLICY "crop_own_all" ON public.crop_predictions FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "disease_own_all" ON public.disease_scans FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "price_own_all" ON public.price_predictions FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "fert_own_all" ON public.fertilizer_predictions FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "cart_own_all" ON public.cart_items FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "chat_own_all" ON public.chat_messages FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Suppliers: public sees approved suppliers (backend hides raw contact fields for anon), owner & admin see own/all
CREATE POLICY "suppliers_read_approved_or_owner" ON public.suppliers FOR SELECT
  USING (is_approved = true OR auth.uid() = owner_id OR public.is_admin(auth.uid()));
CREATE POLICY "suppliers_insert_own" ON public.suppliers FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = owner_id AND is_approved = false);
CREATE POLICY "suppliers_update_own_or_admin" ON public.suppliers FOR UPDATE TO authenticated
  USING (auth.uid() = owner_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = owner_id OR public.is_admin(auth.uid()));

-- Products: public reads active products from approved suppliers; owning approved supplier writes
CREATE POLICY "products_read_public" ON public.products FOR SELECT
  USING (
    (is_active = true AND EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = supplier_id AND s.is_approved = true))
    OR EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = supplier_id AND s.owner_id = auth.uid())
    OR public.is_admin(auth.uid())
  );
CREATE POLICY "products_manage_owner" ON public.products FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = supplier_id AND s.owner_id = auth.uid() AND s.is_approved = true)
    OR public.is_admin(auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.suppliers s WHERE s.id = supplier_id AND s.owner_id = auth.uid() AND s.is_approved = true)
    OR public.is_admin(auth.uid())
  );

-- Produce listings: public sees active listings; farmer owns theirs; admin moderates
CREATE POLICY "produce_read_active_or_owner" ON public.produce_listings FOR SELECT
  USING (status = 'active' OR auth.uid() = farmer_id OR public.is_admin(auth.uid()));
CREATE POLICY "produce_insert_own" ON public.produce_listings FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = farmer_id);
CREATE POLICY "produce_update_own_or_admin" ON public.produce_listings FOR UPDATE TO authenticated
  USING (auth.uid() = farmer_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = farmer_id OR public.is_admin(auth.uid()));
CREATE POLICY "produce_delete_own_or_admin" ON public.produce_listings FOR DELETE TO authenticated
  USING (auth.uid() = farmer_id OR public.is_admin(auth.uid()));

-- Orders: buyer, seller, and admin only
CREATE POLICY "orders_read_parties" ON public.orders FOR SELECT TO authenticated
  USING (auth.uid() = buyer_id OR auth.uid() = seller_id OR public.is_admin(auth.uid()));
CREATE POLICY "orders_insert_buyer" ON public.orders FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = buyer_id AND payment_method = 'cod');
CREATE POLICY "orders_update_parties" ON public.orders FOR UPDATE TO authenticated
  USING (auth.uid() = buyer_id OR auth.uid() = seller_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = buyer_id OR auth.uid() = seller_id OR public.is_admin(auth.uid()));

CREATE POLICY "order_items_read_parties" ON public.order_items FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND (o.buyer_id = auth.uid() OR o.seller_id = auth.uid() OR public.is_admin(auth.uid()))
    )
  );


-- Earnifier 2.0 — Explicit Least-Privilege Grants for Supabase anon & authenticated roles
-- Run this once in Supabase SQL Editor (fixes Postgres 42501 permission denied).
-- Row Level Security (RLS) still protects every row and column!

GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Public browsing (RLS filters rows to approved/active items only)
GRANT SELECT ON public.products TO anon;
GRANT SELECT ON public.produce_listings TO anon;
-- Column-level grant on suppliers so public visitors can NEVER read contact_phone/contact_email
GRANT SELECT (id, business_name, description, categories, state, district, is_approved, created_at)
  ON public.suppliers TO anon;

-- Logged-in users (strictly protected by RLS policies + triggers)
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.farmer_locations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.crop_predictions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.disease_scans TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.price_predictions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.fertilizer_predictions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cart_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chat_messages TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.suppliers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.produce_listings TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.orders TO authenticated;
GRANT SELECT ON public.order_items TO authenticated;


-- Earnifier 2.0 — Fix RLS helper permissions for public (anon) catalog browsing
-- Keeps supplier contact_phone / contact_email and private profiles 100% locked down!

GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.is_supplier_approved(check_supplier_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.suppliers
    WHERE id = check_supplier_id
      AND is_approved = true
  );
$$;

CREATE OR REPLACE FUNCTION public.is_supplier_owner(check_supplier_id uuid, check_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN check_user_id IS NULL THEN false
    ELSE EXISTS (
      SELECT 1
      FROM public.suppliers
      WHERE id = check_supplier_id
        AND owner_id = check_user_id
    )
  END;
$$;

REVOKE ALL ON FUNCTION public.is_supplier_approved(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_supplier_owner(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_supplier_approved(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_supplier_owner(uuid, uuid) TO anon, authenticated;

DROP POLICY IF EXISTS "products_read_public" ON public.products;
CREATE POLICY "products_read_public" ON public.products FOR SELECT
  USING (
    (is_active = true AND public.is_supplier_approved(supplier_id))
    OR public.is_supplier_owner(supplier_id, auth.uid())
    OR public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "products_manage_owner" ON public.products;
CREATE POLICY "products_manage_owner" ON public.products FOR ALL TO authenticated
  USING (
    (public.is_supplier_owner(supplier_id, auth.uid()) AND public.is_supplier_approved(supplier_id))
    OR public.is_admin(auth.uid())
  )
  WITH CHECK (
    (public.is_supplier_owner(supplier_id, auth.uid()) AND public.is_supplier_approved(supplier_id))
    OR public.is_admin(auth.uid())
  );

NOTIFY pgrst, 'reload schema';
