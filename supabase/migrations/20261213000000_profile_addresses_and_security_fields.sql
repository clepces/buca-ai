-- =========================================================================
-- MIGRACIÓN: Campos de Domicilio, Facturación y Seguridad Militar en profiles
-- =========================================================================

ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS home_address jsonb DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS billing_address jsonb DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS recovery_email text,
    ADD COLUMN IF NOT EXISTS recovery_email_verified boolean NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS security_alerts_enabled boolean NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS pin_updated_at timestamptz,
    ADD COLUMN IF NOT EXISTS language text DEFAULT 'es_VE';
