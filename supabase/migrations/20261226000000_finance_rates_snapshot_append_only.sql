-- =========================================================================
-- B.U.C.A. AI - Migración Correctiva: Snapshot Pattern en finance_rates
-- Versión: 20261226000000_finance_rates_snapshot_append_only.sql
-- Hallazgo: H-09 (PK id uuid, append-only, idempotency_key e índice compuesto)
-- =========================================================================

DO $$
DECLARE
    v_has_table boolean;
    v_pk_name text;
    v_pk_cols text[];
    v_con record;
    v_idx record;
BEGIN
    SELECT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = 'finance_rates'
    ) INTO v_has_table;

    IF NOT v_has_table THEN
        RETURN;
    END IF;

    -- 1. Garantizar columnas id uuid e idempotency_key text
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'finance_rates' AND column_name = 'id'
    ) THEN
        ALTER TABLE public.finance_rates ADD COLUMN id uuid NOT NULL DEFAULT gen_random_uuid();
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'finance_rates' AND column_name = 'idempotency_key'
    ) THEN
        ALTER TABLE public.finance_rates ADD COLUMN idempotency_key text;
    END IF;

    -- 2. Si la PK actual es únicamente (tenant_id), reemplazarla por (id)
    SELECT c.conname,
           array_agg(a.attname ORDER BY u.ord)
    INTO v_pk_name, v_pk_cols
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    JOIN LATERAL unnest(c.conkey) WITH ORDINALITY AS u(attnum, ord) ON true
    JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = u.attnum
    WHERE n.nspname = 'public'
      AND t.relname = 'finance_rates'
      AND c.contype = 'p'
    GROUP BY c.conname;

    IF v_pk_name IS NOT NULL AND v_pk_cols = ARRAY['tenant_id'] THEN
        EXECUTE format('ALTER TABLE public.finance_rates DROP CONSTRAINT %I;', v_pk_name);
        ALTER TABLE public.finance_rates ADD CONSTRAINT finance_rates_pkey PRIMARY KEY (id);
    ELSIF v_pk_name IS NULL THEN
        ALTER TABLE public.finance_rates ADD CONSTRAINT finance_rates_pkey PRIMARY KEY (id);
    END IF;

    -- 3. Eliminar restricciones UNIQUE exclusivas sobre (tenant_id)
    FOR v_con IN
        SELECT c.conname
        FROM pg_constraint c
        JOIN pg_class t ON t.oid = c.conrelid
        JOIN pg_namespace n ON n.oid = t.relnamespace
        WHERE n.nspname = 'public'
          AND t.relname = 'finance_rates'
          AND c.contype = 'u'
          AND array_length(c.conkey, 1) = 1
          AND (
              SELECT a.attname
              FROM pg_attribute a
              WHERE a.attrelid = t.oid AND a.attnum = c.conkey[1]
          ) = 'tenant_id'
    LOOP
        EXECUTE format('ALTER TABLE public.finance_rates DROP CONSTRAINT IF EXISTS %I;', v_con.conname);
    END LOOP;

    -- 4. Eliminar índices UNIQUE sueltos exclusivos sobre (tenant_id) que no respalden constraint
    FOR v_idx IN
        SELECT ci.relname AS index_name
        FROM pg_index ix
        JOIN pg_class t ON t.oid = ix.indrelid
        JOIN pg_class ci ON ci.oid = ix.indexrelid
        JOIN pg_namespace n ON n.oid = t.relnamespace
        WHERE n.nspname = 'public'
          AND t.relname = 'finance_rates'
          AND ix.indisunique = true
          AND ix.indisprimary = false
          AND ix.indnatts = 1
          AND (
              SELECT a.attname
              FROM pg_attribute a
              WHERE a.attrelid = t.oid AND a.attnum = ix.indkey[0]
          ) = 'tenant_id'
          AND NOT EXISTS (
              SELECT 1 FROM pg_constraint c WHERE c.conindid = ix.indexrelid
          )
    LOOP
        EXECUTE format('DROP INDEX IF EXISTS public.%I;', v_idx.index_name);
    END LOOP;
END $$;

-- 5. Índice compuesto para lectura rápida del último snapshot por tenant
CREATE INDEX IF NOT EXISTS idx_finance_rates_tenant_updated_at
    ON public.finance_rates (tenant_id, updated_at DESC);

-- 6. Índice único parcial para idempotencia cuando idempotency_key no sea NULL
CREATE UNIQUE INDEX IF NOT EXISTS idx_finance_rates_idempotency_key_unique
    ON public.finance_rates (idempotency_key)
    WHERE idempotency_key IS NOT NULL;
