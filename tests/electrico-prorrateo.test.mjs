// Reparto por días del gasto eléctrico (anual, mensual y diario).
import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateElectricCost,
  calculateElectricCostAnnual,
  calculateElectricCostMonthly,
  calculateElectricCostDaily,
} from "../lib/calculations.ts";

const periodo = (inicio, fin, kwhByd, tarifa) => ({
  id: 1,
  fecha_inicio: inicio,
  fecha_fin: fin,
  kwh_bimestre: 700,
  kwh_byd_periodo: kwhByd,
  costo_kwh_mxn: tarifa,
  costo_total_mxn: 1000,
});

const cerca = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.05, `${msg}: ${a} vs ${b}`);

test("un recibo que cruza de año se reparte por días", () => {
  // 11-dic-2025 → 10-feb-2026 = 61 días; costo = 100 kWh × 61 = 6100
  const p = [periodo("2025-12-11", "2026-02-10", 100, 61)];
  cerca(calculateElectricCostAnnual(p, [], 2025), (6100 * 21) / 61, "2025");
  cerca(calculateElectricCostAnnual(p, [], 2026), (6100 * 40) / 61, "2026");
  cerca(
    calculateElectricCostAnnual(p, [], 2025) + calculateElectricCostAnnual(p, [], 2026),
    6100,
    "suma de años = costo del recibo",
  );
});

test("los meses de un recibo suman el costo completo", () => {
  // 1-ene → 1-mar-2026 = 59 días
  const p = [periodo("2026-01-01", "2026-03-01", 100, 5.9)];
  const ene = calculateElectricCostMonthly(p, [], "2026-01");
  const feb = calculateElectricCostMonthly(p, [], "2026-02");
  const mar = calculateElectricCostMonthly(p, [], "2026-03");
  cerca(ene, (590 * 31) / 59, "enero");
  cerca(feb, (590 * 28) / 59, "febrero");
  assert.equal(mar, 0);
  cerca(ene + feb, 590, "enero + febrero");
});

test("el gasto diario es costo ÷ días dentro del periodo y 0 fuera", () => {
  const p = [periodo("2026-01-01", "2026-03-01", 100, 5.9)];
  cerca(calculateElectricCostDaily(p, [], "2026-01-15"), 10, "día dentro");
  assert.equal(calculateElectricCostDaily(p, [], "2026-03-01"), 0);
  assert.equal(calculateElectricCostDaily(p, [], "2025-12-31"), 0);
});

test("el total histórico no cambia con el reparto", () => {
  const p = [periodo("2025-12-11", "2026-02-10", 100, 61), periodo("2026-02-10", "2026-04-13", 50, 10)];
  assert.equal(calculateElectricCost(p, []).total, 6100 + 500);
});
