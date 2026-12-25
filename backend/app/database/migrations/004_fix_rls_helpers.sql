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
