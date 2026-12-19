import { getSupabaseClient } from "./supabase";
import { calcularCambios, fusionar, type Registro } from "./sync-puro";

// Mantenimiento, otros costos y tickets: el navegador guarda una copia (localStorage)
// y Supabase es la fuente de verdad. Cada guardado se sube en segundo plano.

export type SyncKey = "byd-mantenimiento" | "byd-otros-costos" | "byd-tickets";

const TABLAS: Record<SyncKey, string> = {
  "byd-mantenimiento": "byd_mantenimiento",
  "byd-otros-costos": "byd_otros_costos",
  "byd-tickets": "byd_tickets",
};

export const SYNC_KEYS = Object.keys(TABLAS) as SyncKey[];

export function isSyncKey(k: string): k is SyncKey {
  return Object.prototype.hasOwnProperty.call(TABLAS, k);
}

// ── Estado observable (para el aviso en pantalla) ───────────────────────────
export interface SyncState {
  pendientes: number;
  error: string | null;
  aviso: string | null;
}

export const ESTADO_INICIAL: SyncState = { pendientes: 0, error: null, aviso: null };
let estado: SyncState = ESTADO_INICIAL;
const oyentes = new Set<() => void>();

function cambiarEstado(parche: Partial<SyncState>) {
  estado = { ...estado, ...parche };
  oyentes.forEach((f) => f());
}

export function suscribirSync(f: () => void): () => void {
  oyentes.add(f);
  return () => {
    oyentes.delete(f);
  };
}
export function leerEstadoSync(): SyncState {
  return estado;
}
export function limpiarAvisoSync() {
  cambiarEstado({ aviso: null });
}
export function avisarSync(aviso: string) {
  cambiarEstado({ aviso });
}
export function errorSync(error: string | null) {
  cambiarEstado({ error });
}

// ── Banderas por dispositivo ─────────────────────────────────────────────────
const claveImportado = (k: SyncKey) => `byd-sync-importado-v1:${k}`;
const clavePendiente = (k: SyncKey) => `byd-sync-pendiente:${k}`;

function leerBandera(clave: string): boolean {
  try {
    return localStorage.getItem(clave) === "1";
  } catch {
    return false;
  }
}
function ponerBandera(clave: string, valor: boolean) {
  try {
    if (valor) localStorage.setItem(clave, "1");
    else localStorage.removeItem(clave);
  } catch {
    /* sin almacenamiento local: se ignora */
  }
}

// ── Subida ───────────────────────────────────────────────────────────────────
async function subirRegistros(tabla: string, registros: Registro[]) {
  const sb = getSupabaseClient();
  if (!sb) throw new Error("Supabase no disponible (faltan credenciales).");
  // De a pocos: los tickets pueden llevar una imagen en base64.
  for (let i = 0; i < registros.length; i += 5) {
    const ahora = new Date().toISOString();
    const filas = registros.slice(i, i + 5).map((r) => ({ id: r.id, data: r, updated_at: ahora }));
    const { error } = await sb.from(tabla).upsert(filas as never, { onConflict: "id" });
    if (error) throw new Error(error.message);
  }
}

async function borrarRegistros(tabla: string, ids: string[]) {
  const sb = getSupabaseClient();
  if (!sb) throw new Error("Supabase no disponible (faltan credenciales).");
  const { error } = await sb.from(tabla).delete().in("id", ids);
  if (error) throw new Error(error.message);
}

let cola: Promise<void> = Promise.resolve();

/** Sube en segundo plano lo que cambió entre `antes` y `despues`. */
export function encolarSubida(key: SyncKey, antes: unknown, despues: unknown) {
  const cambios = calcularCambios(antes, despues);
  if (cambios.subir.length === 0 && cambios.borrar.length === 0) return;
  ponerBandera(clavePendiente(key), true);
  cambiarEstado({ pendientes: estado.pendientes + 1 });
  cola = cola
    .then(async () => {
      const tabla = TABLAS[key];
      if (cambios.subir.length) await subirRegistros(tabla, cambios.subir);
      if (cambios.borrar.length) await borrarRegistros(tabla, cambios.borrar);
      ponerBandera(clavePendiente(key), false);
      cambiarEstado({ error: null });
    })
    .catch((err: unknown) => {
      const msg = err instanceof Error ? err.message : "error desconocido";
      console.error("[BYD Wallet] No se pudo sincronizar", key, msg);
      cambiarEstado({ error: `No se pudo guardar en Supabase (${msg}). Los datos siguen en este dispositivo.` });
    })
    .finally(() => cambiarEstado({ pendientes: Math.max(0, estado.pendientes - 1) }));
}

// ── Descarga / importación inicial ──────────────────────────────────────────
export interface ResultadoDescarga {
  lista: Registro[];
  importados: number;
}

/** Trae la lista de Supabase y la combina con la local según `fusionar`. */
export async function sincronizarDescarga(key: SyncKey, locales: unknown): Promise<ResultadoDescarga> {
  const sb = getSupabaseClient();
  if (!sb) throw new Error("Supabase no disponible (faltan credenciales).");
  const tabla = TABLAS[key];
  const { data, error } = await sb.from(tabla).select("id,data").order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  const remotos = ((data ?? []) as { id: string; data: Registro }[]).map((f) => ({ ...f.data, id: f.id }));

  const fusion = fusionar(locales, remotos, {
    yaImporto: leerBandera(claveImportado(key)),
    hayPendientes: leerBandera(clavePendiente(key)),
  });
  if (fusion.faltantesEnRemoto.length) await subirRegistros(tabla, fusion.faltantesEnRemoto);
  ponerBandera(claveImportado(key), true);
  ponerBandera(clavePendiente(key), false);
  return { lista: fusion.lista, importados: fusion.faltantesEnRemoto.length };
}
