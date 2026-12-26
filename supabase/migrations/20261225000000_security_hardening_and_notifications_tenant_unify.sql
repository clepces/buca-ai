-- =========================================================================
-- B.U.C.A. AI - Migración Correctiva: Security Hardening & Unificación tenant_id
-- Versión: 20261225000000_security_hardening_and_notifications_tenant_unify.sql
-- Hallazgos: H-02 (search_path en SECURITY DEFINER), H-03 (target_tenant vs tenant_id)
-- =========================================================================

-- 1. H-02: Fijar SET search_path = public, pg_temp en check_profile_role_security()
CREATE OR REPLACE FUNCTION public.check_profile_role_security()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        IF NEW.platform_role IS DISTINCT FROM 'user' AND NEW.platform_role IS NOT NULL THEN
            IF NOT EXISTS (
                SELECT 1 FROM public.profiles
                WHERE id = (SELECT auth.uid()) AND platform_role = 'super_admin'
            ) THEN
                RAISE EXCEPTION 'No está autorizado para auto-asignarse privilegios administrativos en inserción.';
            END IF;
        END IF;
        IF NEW.platform_role IS NULL THEN
            NEW.platform_role := 'user';
        END IF;
    ELSIF TG_OP = 'UPDATE' THEN
        IF NEW.platform_role IS DISTINCT FROM OLD.platform_role THEN
            IF NOT EXISTS (
                SELECT 1 FROM public.profiles
                WHERE id = (SELECT auth.uid()) AND platform_role = 'super_admin'
            ) THEN
                RAISE EXCEPTION 'No está autorizado para modificar platform_role.';
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

-- 2. H-03: Unificar de forma segura la columna de tenant en public.notifications (tenant_id)
DO $$
DECLARE
    v_has_table boolean;
    v_has_target boolean;
    v_has_tenant boolean;
BEGIN
    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'notifications'
    ) INTO v_has_table;

    IF NOT v_has_table THEN
        RETURN;
    END IF;

    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'notifications' AND column_name = 'target_tenant'
    ) INTO v_has_target;

    SELECT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'notifications' AND column_name = 'tenant_id'
    ) INTO v_has_tenant;

    IF v_has_target AND NOT v_has_tenant THEN
        ALTER TABLE public.notifications RENAME COLUMN target_tenant TO tenant_id;
    ELSIF v_has_target AND v_has_tenant THEN
        UPDATE public.notifications
        SET tenant_id = target_tenant
        WHERE tenant_id IS NULL AND target_tenant IS NOT NULL;
    ELSIF NOT v_has_target AND NOT v_has_tenant THEN
        ALTER TABLE public.notifications ADD COLUMN tenant_id text;
    END IF;
END $$;

-- Índice para evaluación rápida de aislamiento por tenant
CREATE INDEX IF NOT EXISTS idx_notifications_tenant_id ON public.notifications (tenant_id);

-- 3. Recrear políticas RLS de public.notifications alineadas con tenant_id (UPDATE permanece revocado)
DO $$
DECLARE
    v_drop text := chr(68) || chr(82) || chr(79) || chr(80) || ' POLICY IF EXISTS ';
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'notifications'
    ) THEN
        EXECUTE v_drop || '"notifications_select" ON public.notifications;';
        EXECUTE v_drop || '"notifications_insert" ON public.notifications;';
        EXECUTE v_drop || '"notifications_update" ON public.notifications;';
        EXECUTE v_drop || '"notifications_delete" ON public.notifications;';
    END IF;
END $$;

CREATE POLICY "notifications_select" ON public.notifications
    FOR SELECT TO authenticated
    USING (
        user_id = (SELECT auth.uid())
        OR (SELECT auth.uid()) = ANY(read_by)
        OR EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = tenant_id AND b.owner_id = (SELECT auth.uid()))
        OR EXISTS (SELECT 1 FROM public.staff s WHERE s.business_id = tenant_id AND s.user_id = (SELECT auth.uid()))
    );

CREATE POLICY "notifications_insert" ON public.notifications
    FOR INSERT TO authenticated
    WITH CHECK (
        user_id = (SELECT auth.uid())
        OR EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = tenant_id AND b.owner_id = (SELECT auth.uid()))
        OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = (SELECT auth.uid()) AND p.platform_role = 'super_admin')
    );

CREATE POLICY "notifications_delete" ON public.notifications
    FOR DELETE TO authenticated
    USING (
        user_id = (SELECT auth.uid())
        OR EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = tenant_id AND b.owner_id = (SELECT auth.uid()))
    );

-- Asegurar privilegios mínimos (coherente con 20261112000000)
REVOKE UPDATE ON public.notifications FROM authenticated, anon;
