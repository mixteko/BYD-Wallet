-- BYD Wallet v0.6.6 — Política RLS de INSERT para la tabla recargas
--
-- Contexto:
-- La tabla `recargas` tiene RLS habilitado con UNA política de SELECT para anon
-- (por eso la app lee las 19 recargas), pero NO existe política de INSERT.
-- Al crear una recarga nueva de gasolina, Supabase rechaza el INSERT con
-- error 42501: "new row violates row-level security policy".
--
-- Operaciones reales de BYD Wallet sobre public.recargas:
--   - SELECT: ya existe (lectura de las 19 recargas + refresco tras guardar).
--   - INSERT: NECESARIO — crear recargas nuevas de gasolina (este fix).
--   - UPDATE / DELETE: NO las realiza el código actual (editar/eliminar
--     gasolina aún va a localStorage). Por eso NO se agregan políticas para
--     estas operaciones, para no abrir permisos innecesarios.
--
-- Patrón coherente con la arquitectura actual: app anónima sin autenticación,
-- rol `anon`, tabla sin columna user_id (igual que 008_cargas_electricas_rls_write.sql).
--
-- Ejecutar en el SQL Editor de Supabase. Es idempotente.

DROP POLICY IF EXISTS "Allow insert recargas" ON public.recargas;

CREATE POLICY "Allow insert recargas" ON public.recargas
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

-- Los 19 registros fueron importados con id explícito (1..19); si la secuencia no
-- se sincronizó, el siguiente INSERT intentaría id=1 y fallaría con llave duplicada.
-- Esto re-sincroniza la secuencia al MAX(id) actual.
SELECT setval(
  pg_get_serial_sequence('public.recargas', 'id'),
  (SELECT COALESCE(MAX(id), 1) FROM public.recargas)
);
