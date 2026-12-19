// Lógica pura de sincronización (sin red ni navegador) para poder probarla.

export interface Registro {
  id: string;
  [campo: string]: unknown;
}

export interface Cambios {
  /** Registros nuevos o modificados que hay que subir. */
  subir: Registro[];
  /** Ids que existían antes y ya no están. */
  borrar: string[];
}

function conId(lista: unknown): Registro[] {
  if (!Array.isArray(lista)) return [];
  return lista.filter((e): e is Registro => !!e && typeof (e as Registro).id === "string" && (e as Registro).id !== "");
}

/** Diferencia entre la lista local anterior y la nueva. */
export function calcularCambios(antes: unknown, despues: unknown): Cambios {
  const previos = new Map(conId(antes).map((e) => [e.id, JSON.stringify(e)]));
  const nuevos = conId(despues);
  const idsNuevos = new Set(nuevos.map((e) => e.id));
  return {
    subir: nuevos.filter((e) => previos.get(e.id) !== JSON.stringify(e)),
    borrar: [...previos.keys()].filter((id) => !idsNuevos.has(id)),
  };
}

export interface Fusion {
  /** Lista que debe quedar guardada en el dispositivo. */
  lista: Registro[];
  /** Registros que solo existían en el dispositivo y hay que subir a la base. */
  faltantesEnRemoto: Registro[];
}

/**
 * Decide qué lista queda en el dispositivo.
 * - Si el dispositivo nunca importó, o tiene cambios sin subir, o la base está vacía:
 *   se unen ambos lados (la versión de la base gana si el id coincide) y lo que solo
 *   estaba aquí se sube. Así no se pierde nada.
 * - En los demás casos la base manda (propaga ediciones y borrados de otros dispositivos).
 */
export function fusionar(locales: unknown, remotos: unknown, opciones: { yaImporto: boolean; hayPendientes: boolean }): Fusion {
  const local = conId(locales);
  const remoto = conId(remotos);
  const unir = !opciones.yaImporto || opciones.hayPendientes || remoto.length === 0;
  if (!unir) return { lista: remoto, faltantesEnRemoto: [] };
  const idsRemotos = new Set(remoto.map((e) => e.id));
  const faltantes = local.filter((e) => !idsRemotos.has(e.id));
  return { lista: [...remoto, ...faltantes], faltantesEnRemoto: faltantes };
}
