-- BYD Wallet — Acceso solo para usuarios con sesión (Supabase Auth)
--
-- EJECUTAR SOLO DESPUÉS de:
--   1. Crear tu usuario en Supabase: Authentication → Users → Add user (correo y contraseña).
--   2. Probar que la app pide correo y contraseña y muestra tus datos.
-- Si se ejecuta antes, la app dejará de leer datos hasta que inicies sesión.
--
-- Qué hace: quita a "anon" (la clave pública) el acceso a las tablas de BYD.
-- Solo los usuarios autenticados pueden leer y escribir.
-- Ejecutar en el SQL Editor de Supabase. Es idempotente.

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['recargas','cargas_electricas','periodos_electricos',
                           'configuracion','maintenance_records','maintenance_extra_costs']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO authenticated', t);
    EXECUTE format('DROP POLICY IF EXISTS "auth_all_%s" ON public.%I', t, t);
    EXECUTE format('CREATE POLICY "auth_all_%s" ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true)', t, t);
  END LOOP;
END $$;

-- Secuencias de id (para que los INSERT de usuarios autenticados funcionen)
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
