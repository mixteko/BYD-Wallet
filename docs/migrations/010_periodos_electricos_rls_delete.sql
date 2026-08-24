-- BYD Wallet v0.6.6 — Política RLS de DELETE para la tabla periodos_electricos
--
-- Contexto:
-- La tabla `periodos_electricos` permite SELECT e INSERT (los recibos se leen y
-- se crean), pero el DELETE no persiste: la fila permanece tras pulsar Eliminar.
-- Causa: la tabla tiene RLS habilitado con políticas SELECT/INSERT y NO existe
-- política DELETE para el rol anon; el DELETE de PostgREST termina afectando
-- 0 filas en silencio (sin error), y la app lo reportaba como éxito.
--
-- Esta migración añade ÚNICAMENTE la política de DELETE para el rol anon
-- (app sin autenticación de usuario). No modifica políticas de otras tablas.
-- Ejecutar en Supabase → SQL Editor.

DROP POLICY IF EXISTS "anon_delete_periodos_electricos" ON periodos_electricos;
CREATE POLICY "anon_delete_periodos_electricos"
  ON periodos_electricos
  FOR DELETE
  TO anon
  USING (true);
