"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { getSupabaseClient } from "@/lib/supabase";
import { ESTADO_INICIAL, leerEstadoSync, limpiarAvisoSync, suscribirSync } from "@/lib/sync";

// Aviso fijo: error al sincronizar con Supabase o registros importados.
function AvisoSync() {
  const sync = useSyncExternalStore(suscribirSync, leerEstadoSync, () => ESTADO_INICIAL);

  useEffect(() => {
    if (!sync.aviso) return;
    const t = setTimeout(limpiarAvisoSync, 10000);
    return () => clearTimeout(t);
  }, [sync.aviso]);

  if (!sync.error && !sync.aviso && sync.pendientes === 0) return null;
  const esError = !!sync.error;
  return (
    <div
      role="status"
      className={`fixed left-3 right-3 top-3 z-50 mx-auto max-w-md rounded-lg border px-3 py-2 text-xs ${
        esError ? "border-red-500/30 bg-red-950/90 text-red-200" : "border-emerald-500/30 bg-emerald-950/90 text-emerald-200"
      }`}
    >
      {esError ? sync.error : sync.aviso ?? "Guardando en Supabase…"}
    </div>
  );
}

// Pantalla de acceso: la app solo se muestra con sesión iniciada en Supabase Auth.
export default function AuthGate({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<"cargando" | "sin_sesion" | "con_sesion">(
    () => (getSupabaseClient() ? "cargando" : "sin_sesion"),
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(
    () => (getSupabaseClient() ? null : "No hay conexión con Supabase. Revisa la configuración."),
  );
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const sb = getSupabaseClient();
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => {
      setEstado(data.session ? "con_sesion" : "sin_sesion");
    });
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      setEstado(session ? "con_sesion" : "sin_sesion");
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabaseClient();
    if (!sb) return;
    setEnviando(true);
    setError(null);
    const { error: err } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    setEnviando(false);
    if (err) {
      setError(err.message.includes("Invalid login")
        ? "Correo o contraseña incorrectos."
        : `No se pudo iniciar sesión: ${err.message}`);
      return;
    }
    setPassword("");
  }

  if (estado === "cargando") {
    return <div className="flex min-h-screen items-center justify-center text-sm text-white/50">Cargando…</div>;
  }

  if (estado === "con_sesion") {
    return (
      <>
        {children}
        <AvisoSync />
        <button
          type="button"
          onClick={() => getSupabaseClient()?.auth.signOut()}
          className="fixed bottom-3 right-3 z-50 rounded-md border border-white/10 bg-black/60 px-2 py-1 text-[11px] text-white/50 hover:text-white/80"
        >
          Cerrar sesión
        </button>
      </>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form onSubmit={entrar} className="w-full max-w-sm space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <div>
          <h1 className="text-lg font-semibold text-white">BYD Wallet</h1>
          <p className="text-xs text-white/50">Inicia sesión para continuar.</p>
        </div>
        <label className="block space-y-1">
          <span className="text-xs text-white/60">Correo</span>
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-white/30"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-xs text-white/60">Contraseña</span>
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-md border border-white/10 bg-black/30 px-3 py-2 text-sm text-white outline-none focus:border-white/30"
          />
        </label>
        {error && <p className="text-xs text-red-400">{error}</p>}
        <button
          type="submit"
          disabled={enviando}
          className="w-full rounded-md bg-byd-500 px-3 py-2 text-sm font-semibold text-black disabled:opacity-50"
        >
          {enviando ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </div>
  );
}
