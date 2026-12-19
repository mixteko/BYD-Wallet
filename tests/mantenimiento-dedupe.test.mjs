// Dos servicios distintos del mismo mes y mismo costo no deben colapsar en uno.
import test from "node:test";
import assert from "node:assert/strict";
import { resolveAllMaintenanceGastoRows, resolveAllNormalizedMaintenance } from "../lib/calculations.ts";

const a = { id: "a", fecha: "2026-03-05", costo: 1000, estado: "completado", km: 15000 };
const b = { id: "b", fecha: "2026-03-20", costo: 1000, estado: "completado", km: 30000 };
const sinKmA = { id: "c", fecha: "2026-05-02", costo: 500, estado: "completado" };
const sinKmB = { id: "d", fecha: "2026-05-28", costo: 500, estado: "completado" };
// Mismo servicio guardado dos veces (local + base): debe contar una sola vez.
const copia = { id: "copia", fecha: "2026-03-05", costo: 1000, estado: "completado", km: 15000 };

test("servicios distintos del mismo mes y costo cuentan ambos", () => {
  const rows = resolveAllMaintenanceGastoRows(null, [a, b]);
  assert.equal(rows.length, 2);
  assert.equal(rows.reduce((s, r) => s + r.costo, 0), 2000);
});

test("servicios sin km en el mismo mes y costo cuentan ambos", () => {
  const rows = resolveAllMaintenanceGastoRows(null, [sinKmA, sinKmB]);
  assert.equal(rows.reduce((s, r) => s + r.costo, 0), 1000);
});

test("el mismo servicio duplicado (local + base) cuenta una vez", () => {
  const rows = resolveAllMaintenanceGastoRows([copia], [a]);
  assert.equal(rows.reduce((s, r) => s + r.costo, 0), 1000);
  assert.equal(resolveAllNormalizedMaintenance([copia], [a]).length, 1);
});
