// Pruebas de la lógica de sincronización (lib/sync-puro.ts). Ejecutar: npm test
import test from "node:test";
import assert from "node:assert/strict";
import { calcularCambios, fusionar } from "../lib/sync-puro.ts";

const a = { id: "a", costo: 100 };
const b = { id: "b", costo: 200 };

test("calcularCambios: registro nuevo, modificado y borrado", () => {
  const antes = [a, b];
  const despues = [{ id: "a", costo: 150 }, { id: "c", costo: 1 }];
  const c = calcularCambios(antes, despues);
  assert.deepEqual(c.subir.map((e) => e.id).sort(), ["a", "c"]);
  assert.deepEqual(c.borrar, ["b"]);
});

test("calcularCambios: sin cambios no sube ni borra", () => {
  const c = calcularCambios([a, b], [a, b]);
  assert.equal(c.subir.length, 0);
  assert.equal(c.borrar.length, 0);
});

test("calcularCambios: ignora entradas sin id y datos inválidos", () => {
  const c = calcularCambios(null, [{ costo: 5 }, null, { id: "", x: 1 }, a]);
  assert.deepEqual(c.subir.map((e) => e.id), ["a"]);
  assert.deepEqual(calcularCambios("x", undefined), { subir: [], borrar: [] });
});

test("fusionar: primera importación une local y base, lo local-solo se sube", () => {
  const f = fusionar([a, b], [{ id: "b", costo: 999 }], { yaImporto: false, hayPendientes: false });
  assert.deepEqual(f.lista.map((e) => e.id), ["b", "a"]);
  assert.equal(f.lista.find((e) => e.id === "b").costo, 999, "la versión de la base gana si el id coincide");
  assert.deepEqual(f.faltantesEnRemoto.map((e) => e.id), ["a"]);
});

test("fusionar: ya importado y base con datos, la base manda (propaga borrados)", () => {
  const f = fusionar([a, b], [b], { yaImporto: true, hayPendientes: false });
  assert.deepEqual(f.lista.map((e) => e.id), ["b"]);
  assert.equal(f.faltantesEnRemoto.length, 0);
});

test("fusionar: base vacía y datos locales NO borra lo local, lo sube", () => {
  const f = fusionar([a, b], [], { yaImporto: true, hayPendientes: false });
  assert.deepEqual(f.lista.map((e) => e.id), ["a", "b"]);
  assert.equal(f.faltantesEnRemoto.length, 2);
});

test("fusionar: con cambios pendientes sin subir se conserva lo local", () => {
  const f = fusionar([a, { id: "nuevo", costo: 7 }], [a], { yaImporto: true, hayPendientes: true });
  assert.deepEqual(f.lista.map((e) => e.id), ["a", "nuevo"]);
  assert.deepEqual(f.faltantesEnRemoto.map((e) => e.id), ["nuevo"]);
});

test("fusionar: local vacío y base con datos trae los de la base", () => {
  const f = fusionar([], [a, b], { yaImporto: false, hayPendientes: false });
  assert.deepEqual(f.lista.map((e) => e.id), ["a", "b"]);
  assert.equal(f.faltantesEnRemoto.length, 0);
});
