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
