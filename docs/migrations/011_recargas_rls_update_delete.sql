-- BYD Wallet — Políticas RLS de UPDATE y DELETE para la tabla recargas
--
-- Contexto:
-- Editar y eliminar recargas de gasolina ahora escribe en Supabase (antes solo
-- cambiaba localStorage). Sin estas políticas, la base rechaza ambas operaciones.
--
-- ADVERTENCIA: la app usa la clave pública (anon) en el navegador. Con estas
-- políticas, cualquiera que tenga la URL y la clave puede editar o borrar
-- recargas. Mismo patrón que ya usan cargas_electricas y periodos_electricos.
--
-- Ejecutar en el SQL Editor de Supabase. Es idempotente.

DROP POLICY IF EXISTS "Allow update recargas" ON public.recargas;
CREATE POLICY "Allow update recargas" ON public.recargas
  FOR UPDATE TO anon, authenticated
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow delete recargas" ON public.recargas;
CREATE POLICY "Allow delete recargas" ON public.recargas
  FOR DELETE TO anon, authenticated
  USING (true);
