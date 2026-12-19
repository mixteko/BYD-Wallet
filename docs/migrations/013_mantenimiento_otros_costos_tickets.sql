-- BYD Wallet — Mantenimiento, otros costos y tickets en Supabase
--
-- Antes vivían solo en el navegador (localStorage). Ahora Supabase es la fuente de
-- verdad y el navegador guarda una copia. Cada registro se guarda completo en `data`
-- (jsonb), así la app no depende de columnas y los tickets conservan su imagen.
--
-- Acceso solo para usuarios con sesión (igual que la migración 012).
-- Ejecutar en el SQL Editor de Supabase ANTES de abrir la app nueva. Es idempotente.

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['byd_mantenimiento','byd_otros_costos','byd_tickets']
  LOOP
    EXECUTE format('CREATE TABLE IF NOT EXISTS public.%I (
      id text PRIMARY KEY,
      data jsonb NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    )', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO authenticated', t);
    EXECUTE format('DROP POLICY IF EXISTS "auth_all_%s" ON public.%I', t, t);
    EXECUTE format('CREATE POLICY "auth_all_%s" ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true)', t, t);
  END LOOP;
END $$;
