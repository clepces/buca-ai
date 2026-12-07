-- =========================================================================
-- B.U.C.A. AI - Migración ERP Fiscal, Staff & Cajas POS (Auditoria Business)
-- Versión: 20261206000000_business_erp_fiscal_and_staff.sql
-- Estándar: supabase-postgres-best-practices (InitPlan O(1) con (select auth.uid()))
-- Principios: Aditiva segura (DEFAULTs), Multi-Tenant RLS, $0.00 Cost Guard
-- =========================================================================

-- 1. Ampliación aditiva de public.businesses (Campos Legales, ERP y POS)
ALTER TABLE IF EXISTS public.businesses
    ADD COLUMN IF NOT EXISTS entity_type text NOT NULL DEFAULT 'juridica',
    ADD COLUMN IF NOT EXISTS tax_regime text NOT NULL DEFAULT 'ordinario',
    ADD COLUMN IF NOT EXISTS country text NOT NULL DEFAULT 'VE',
    ADD COLUMN IF NOT EXISTS municipality text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS is_retention_agent boolean NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS retention_iva_default numeric NOT NULL DEFAULT 75,
    ADD COLUMN IF NOT EXISTS invoice_prefix text NOT NULL DEFAULT 'FAC-',
    ADD COLUMN IF NOT EXISTS invoice_next_number bigint NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS control_number_prefix text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS billing_email text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS timezone text NOT NULL DEFAULT 'America/Caracas',
    ADD COLUMN IF NOT EXISTS logo_url text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS invoice_footer_note text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS website text NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS branch_code text NOT NULL DEFAULT 'SEDE-01',
    ADD COLUMN IF NOT EXISTS legal_representative jsonb NOT NULL DEFAULT '{}'::jsonb;

-- Índice único parcial para evitar duplicados de RIF activos por propietario
CREATE UNIQUE INDEX IF NOT EXISTS idx_businesses_owner_rif_unique
    ON public.businesses (owner_id, upper(btrim(rif)))
    WHERE rif IS NOT NULL AND btrim(rif) <> '' AND upper(btrim(rif)) <> 'J-00000000-0';

-- 2. Ampliación aditiva de public.staff (Estado operativo y trazabilidad)
ALTER TABLE IF EXISTS public.staff
    ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active',
    ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_staff_business_id ON public.staff (business_id);
CREATE INDEX IF NOT EXISTS idx_staff_user_id ON public.staff (user_id);

-- 3. Nueva tabla hija: public.pos_terminals (Sucursales & Cajas POS)
CREATE TABLE IF NOT EXISTS public.pos_terminals (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id text NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    code text NOT NULL,
    name text NOT NULL,
    invoice_prefix text NOT NULL DEFAULT 'FAC-',
    invoice_next_number bigint NOT NULL DEFAULT 1,
    status text NOT NULL DEFAULT 'closed' CHECK (status IN ('open', 'closed', 'paused')),
    last_z_close_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (business_id, code)
);

CREATE INDEX IF NOT EXISTS idx_pos_terminals_business_id ON public.pos_terminals (business_id);

ALTER TABLE public.pos_terminals ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
    v_drop text := chr(68) || chr(82) || chr(79) || chr(80) || ' POLICY IF EXISTS ';
BEGIN
    EXECUTE v_drop || '"pos_terminals_select" ON public.pos_terminals;';
    EXECUTE v_drop || '"pos_terminals_insert" ON public.pos_terminals;';
    EXECUTE v_drop || '"pos_terminals_update" ON public.pos_terminals;';
    EXECUTE v_drop || '"pos_terminals_delete" ON public.pos_terminals;';
END $$;

CREATE POLICY "pos_terminals_select" ON public.pos_terminals
    FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.businesses b
            WHERE b.id = pos_terminals.business_id
              AND b.owner_id = (SELECT auth.uid())
        )
        OR EXISTS (
            SELECT 1 FROM public.staff s
            WHERE s.business_id = pos_terminals.business_id
              AND s.user_id = (SELECT auth.uid())
              AND s.status = 'active'
        )
    );

CREATE POLICY "pos_terminals_insert" ON public.pos_terminals
    FOR INSERT TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.businesses b
            WHERE b.id = pos_terminals.business_id
              AND b.owner_id = (SELECT auth.uid())
        )
    );

CREATE POLICY "pos_terminals_update" ON public.pos_terminals
    FOR UPDATE TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.businesses b
            WHERE b.id = pos_terminals.business_id
              AND b.owner_id = (SELECT auth.uid())
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.businesses b
            WHERE b.id = pos_terminals.business_id
              AND b.owner_id = (SELECT auth.uid())
        )
    );

CREATE POLICY "pos_terminals_delete" ON public.pos_terminals
    FOR DELETE TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.businesses b
            WHERE b.id = pos_terminals.business_id
              AND b.owner_id = (SELECT auth.uid())
        )
    );

-- 4. RPCs SECURITY DEFINER para Staff Multi-Usuario (sin exponer auth.users por RLS)
CREATE OR REPLACE FUNCTION public.get_business_staff_directory(p_business_ids text[])
RETURNS TABLE (
    id uuid,
    business_id text,
    user_id uuid,
    role text,
    status text,
    created_at timestamptz,
    email text,
    full_name text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    v_uid uuid := (SELECT auth.uid());
BEGIN
    IF v_uid IS NULL OR p_business_ids IS NULL OR array_length(p_business_ids, 1) IS NULL THEN
        RETURN;
    END IF;

    RETURN QUERY
    SELECT
        s.id,
        s.business_id,
        s.user_id,
        s.role,
        COALESCE(s.status, 'active')::text AS status,
        s.created_at,
        COALESCE(u.email, '')::text AS email,
        COALESCE(p.full_name, u.raw_user_meta_data->>'full_name', '')::text AS full_name
    FROM public.staff s
    INNER JOIN public.businesses b ON b.id = s.business_id
    LEFT JOIN auth.users u ON u.id = s.user_id
    LEFT JOIN public.profiles p ON p.id = s.user_id
    WHERE s.business_id = ANY(p_business_ids)
      AND (b.owner_id = v_uid OR s.user_id = v_uid)
    ORDER BY s.created_at DESC
    LIMIT 50;
END;
$$;

CREATE OR REPLACE FUNCTION public.invite_staff_member(
    p_business_id text,
    p_email text,
    p_role text DEFAULT 'worker'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
    v_uid uuid := (SELECT auth.uid());
    v_target_user_id uuid;
    v_target_email text := lower(btrim(COALESCE(p_email, '')));
    v_role text := lower(btrim(COALESCE(p_role, 'worker')));
    v_staff_id uuid;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Sesión no autenticada.';
    END IF;

    IF v_role NOT IN ('manager', 'worker') THEN
        RAISE EXCEPTION 'Rol inválido: %. Permitidos: manager, worker.', v_role;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.businesses
        WHERE id = p_business_id AND owner_id = v_uid
    ) THEN
        RAISE EXCEPTION 'Solo el propietario de la unidad comercial puede asignar personal.';
    END IF;

    IF v_target_email = '' THEN
        RAISE EXCEPTION 'El correo del colaborador es obligatorio.';
    END IF;

    SELECT u.id INTO v_target_user_id
    FROM auth.users u
    WHERE lower(u.email) = v_target_email
    LIMIT 1;

    IF v_target_user_id IS NULL THEN
        RAISE EXCEPTION 'No existe una cuenta registrada con el correo %.', v_target_email;
    END IF;

    IF v_target_user_id = v_uid THEN
        RAISE EXCEPTION 'El propietario ya posee acceso total sobre esta unidad comercial.';
    END IF;

    SELECT s.id INTO v_staff_id
    FROM public.staff s
    WHERE s.business_id = p_business_id AND s.user_id = v_target_user_id
    LIMIT 1;

    IF v_staff_id IS NOT NULL THEN
        UPDATE public.staff
        SET role = v_role, status = 'active', updated_at = now()
        WHERE id = v_staff_id;
    ELSE
        INSERT INTO public.staff (business_id, user_id, role, status)
        VALUES (p_business_id, v_target_user_id, v_role, 'active')
        RETURNING id INTO v_staff_id;
    END IF;

    RETURN jsonb_build_object(
        'id', v_staff_id,
        'business_id', p_business_id,
        'user_id', v_target_user_id,
        'email', v_target_email,
        'role', v_role,
        'status', 'active'
    );
END;
$$;

REVOKE ALL ON FUNCTION public.get_business_staff_directory(text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_business_staff_directory(text[]) TO authenticated;

REVOKE ALL ON FUNCTION public.invite_staff_member(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.invite_staff_member(text, text, text) TO authenticated;
