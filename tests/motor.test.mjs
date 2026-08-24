// BYD Wallet — Tests funcionales del motor de rendimiento eléctrico/global.
// Regla de procedencia: isKmEvRealConfiable(c) = kWh>0 && kmEv>0 && kmEvOrigen==="real" && kwhOrigen!=="derivado".
// Ejecutar desde la raíz del repo: node tests/motor.test.mjs
import {
  isKmEvRealConfiable,
  calculateEvKmPerKwh,
  calculatePctKmEv,
  buildEvEfficiencyHistory,
  buildEfficiencySeries,
  buildGlobalFuelEfficiencyHistory,
  calculateIndiceEficienciaHibrida,
  periodosSeTraslapan,
  getUltimoReciboElectrico,
  isPeriodoElectricoValido,
} from "../lib/calculations.ts";

let failures = 0;
function check(cond, label, detail) {
  if (cond) {
    console.log(`  ✅ ${label}`);
  } else {
    failures += 1;
    console.log(`  ❌ ${label}`, detail ?? "");
  }
}

// ── Datos comunes ───────────────────────────────────────────────────────────
const fuelRows = [
  { fecha: "10/01/26", costo: 500, litros: 30, kilometraje: 15000 },
  { fecha: "20/01/26", costo: 500, litros: 30, kilometraje: 15550 },
  { fecha: "30/01/26", costo: 500, litros: 25, kilometraje: 16100 },
];
const confiable = { fecha: "25/01/26", costo: 120, kwhCargados: 15, kmEvObtenidos: 111, kmEvOrigen: "real", kwhOrigen: "estimado", tipoCarga: "Electrolinera" };

console.log("\n[A] Datos confiables: kmEvOrigen=real, kwhOrigen=estimado → 111/15 = 7.40");
{
  const pts = buildEvEfficiencyHistory([confiable]);
  check(pts.length === 1, "genera 1 punto", pts);
  check(pts[0]?.kmKwh === 7.4, `km/kWh = 7.40 (obtuvo ${pts[0]?.kmKwh})`);
  check(isKmEvRealConfiable(confiable) === true, "isKmEvRealConfiable → true");
  check(calculateEvKmPerKwh([confiable]) === 7.4, "calculateEvKmPerKwh = 7.4");
  const ieh = calculateIndiceEficienciaHibrida(fuelRows, [], [confiable], 16100);
  check(ieh.kmPerKwh === 7.4, "IEH kmPerKwh = 7.4 (participa)");
  check(ieh.components !== null && ieh.components.evScore != null, "IEH evScore calculado (participa)");
}

console.log("\n[B] Sin km real: km=0 → no participa");
{
  const sinKm = { ...confiable, kmEvObtenidos: 0, kmEvOrigen: "estimado" };
  check(buildEvEfficiencyHistory([sinKm]).length === 0, "km=0 → serie vacía");
  check(isKmEvRealConfiable(sinKm) === false, "isKmEvRealConfiable → false");
  check(calculateEvKmPerKwh([sinKm]) === null, "calculateEvKmPerKwh → null");
}

console.log("\n[C] Legacy sin procedencia → no participa");
{
  const sinProc = { fecha: "25/01/26", costo: 120, kwhCargados: 15, kmEvObtenidos: 93, tipoCarga: "Electrolinera" };
  const legacyExplicito = { ...sinProc, kmEvOrigen: "legacy-desconocido", kwhOrigen: "estimado" };
  check(buildEvEfficiencyHistory([sinProc]).length === 0, "sin campos de procedencia → serie vacía");
  check(buildEvEfficiencyHistory([legacyExplicito]).length === 0, "legacy-desconocido → serie vacía");
  check(isKmEvRealConfiable(sinProc) === false, "isKmEvRealConfiable → false (sin procedencia)");
  const ieh = calculateIndiceEficienciaHibrida(fuelRows, [], [legacyExplicito], 16100);
  check(ieh.kmPerKwh === null, "IEH kmPerKwh = null (legacy no participa)");
  check(ieh.components !== null && ieh.components.evScore === null, "IEH evScore = null (legacy no participa)");
}

console.log("\n[D] Caso circular legacy: kmEvOrigen=real, kwhOrigen=derivado → excluido");
{
  const circular = { fecha: "25/01/26", costo: 120, kwhCargados: 15, kmEvObtenidos: 93, kmEvOrigen: "real", kwhOrigen: "derivado", tipoCarga: "Pública" };
  check(buildEvEfficiencyHistory([circular]).length === 0, "circular (ratio 6.2) → excluido de la serie");
  check(isKmEvRealConfiable(circular) === false, "isKmEvRealConfiable → false (kwh derivado)");
  const ieh = calculateIndiceEficienciaHibrida(fuelRows, [], [circular], 16100);
  check(ieh.kmPerKwh === null, "IEH kmPerKwh = null (circular excluido)");
  check(ieh.components !== null && ieh.components.evScore === null, "IEH evScore = null (circular excluido)");
}

console.log("\n[E] Ningún escenario sin datos confiables genera 6.2 artificial");
{
  const casos = [
    { fecha: "25/01/26", costo: 120, kwhCargados: 15, kmEvObtenidos: 0, kmEvOrigen: "estimado", kwhOrigen: "estimado" },
    { fecha: "25/01/26", costo: 120, kwhCargados: 15, kmEvObtenidos: 93 }, // sin procedencia
    { fecha: "25/01/26", costo: 120, kwhCargados: 15, kmEvObtenidos: 93, kmEvOrigen: "legacy-desconocido", kwhOrigen: "estimado" },
    { fecha: "25/01/26", costo: 120, kwhCargados: 15, kmEvObtenidos: 93, kmEvOrigen: "real", kwhOrigen: "derivado" },
  ];
  casos.forEach((c, i) => {
    const pts = buildEvEfficiencyHistory([c]);
    check(pts.length === 0, `caso ${i + 1}: serie vacía (sin 6.2)`);
  });
  const todas = buildEvEfficiencyHistory(casos);
  check(todas.length === 0, "combinación de no-confiables → sin puntos");
  const ptsConf = buildEvEfficiencyHistory([confiable]);
  check(ptsConf[0]?.kmKwh === 7.4, "caso confiable → 7.40 (no 6.2)");
}

console.log("\n[3] Serie global acumulada (gasolina) — sin cambios");
{
  const global = buildGlobalFuelEfficiencyHistory(fuelRows);
  check(global.length === 2, `global genera 2 puntos (obtuvo ${global.length})`, global);
  check(global[0]?.kmLGlobal === 18.33, `punto 1 = 18.33 (obtuvo ${global[0]?.kmLGlobal})`);
  check(global[1]?.kmLGlobal === 20, `punto 2 = 20.00 acumulado (obtuvo ${global[1]?.kmLGlobal})`);
  const series = buildEfficiencySeries(fuelRows, []);
  check(series.gasolineSeries.length === 2, "gasolina sigue generándose sin cargas EV");
  check(series.globalSeries.length === 2, "global sigue generándose sin cargas EV");
  check(series.electricSeries.length === 0, "eléctrica vacía sin cargas EV");
}

console.log("\n[F] pctKmEv (IEH 'Uso EV') — solo km EV confiables");
{
  const kmRecorridos = 1100;
  const conf = { fecha: "25/01/26", costo: 120, kwhCargados: 15, kmEvObtenidos: 111, kmEvOrigen: "real", kwhOrigen: "estimado", tipoCarga: "Electrolinera" };
  const legacy = { fecha: "26/01/26", costo: 100, kwhCargados: 15, kmEvObtenidos: 93, tipoCarga: "Pública" };
  const circular = { fecha: "27/01/26", costo: 100, kwhCargados: 15, kmEvObtenidos: 93, kmEvOrigen: "real", kwhOrigen: "derivado", tipoCarga: "Pública" };
  check(calculatePctKmEv(kmRecorridos, [conf]) === 10.09, `pctKmEv solo confiable = 10.09 (obtuvo ${calculatePctKmEv(kmRecorridos, [conf])})`);
  check(calculatePctKmEv(kmRecorridos, [legacy, circular]) === 0, "pctKmEv legacy/circular (sin confiables) = 0");
  check(calculatePctKmEv(kmRecorridos, [conf, legacy, circular]) === 10.09, "pctKmEv confiable + legacy = 10.09 (legacy excluido)");
  const iehCon = calculateIndiceEficienciaHibrida(fuelRows, [], [conf, legacy, circular], 16100);
  const iehSin = calculateIndiceEficienciaHibrida(fuelRows, [], [conf], 16100);
  check(iehCon.pctKmEv === 10.09 && iehSin.pctKmEv === 10.09, "IEH pctKmEv idéntico con/sin legacy");
  check(iehCon.score === iehSin.score, `IEH score sin inflación por datos no confiables (${iehCon.score} === ${iehSin.score})`);
}

console.log("\n[G] Traslape de periodos (helper puro)");
{
  // a) fin == inicio contiguo → PERMITIDO
  check(periodosSeTraslapan("2026-08-10", "2026-09-10", "2026-07-11", "2026-08-10") === false, "a) contiguo fin==inicio → PERMITIDO");
  // b) traslape real → RECHAZADO
  check(periodosSeTraslapan("2026-08-01", "2026-08-20", "2026-07-11", "2026-08-10") === true, "b) traslape real → RECHAZADO");
  // c) contenido dentro de otro → RECHAZADO
  check(periodosSeTraslapan("2026-07-20", "2026-07-30", "2026-07-11", "2026-08-10") === true, "c) contenido → RECHAZADO");
  // d) duplicado exacto → RECHAZADO
  check(periodosSeTraslapan("2026-07-11", "2026-08-10", "2026-07-11", "2026-08-10") === true, "d) duplicado exacto → RECHAZADO");
}

console.log("\n[H] getUltimoReciboElectrico (orden-independiente) e isPeriodoElectricoValido (fecha robusta)");
{
  const base = [
    { id: 6, fecha_inicio: "2025-08-12", fecha_fin: "2025-10-14", kwh_bimestre: 846, costo_total_mxn: 1149, costo_kwh_mxn: 1.3582, kwh_byd_periodo: 300 },
    { id: 9, fecha_inicio: "2026-07-11", fecha_fin: "2026-08-10", kwh_bimestre: 979, costo_total_mxn: 1478, costo_kwh_mxn: 1.5097, kwh_byd_periodo: 234.3 },
    { id: 4, fecha_inicio: "2026-06-03", fecha_fin: "2026-06-17", kwh_bimestre: 445, costo_total_mxn: 1150, costo_kwh_mxn: 2.5843, kwh_byd_periodo: 0 },
  ];
  const asc = [...base].sort((a, b) => (a.fecha_fin < b.fecha_fin ? -1 : 1));
  const desc = [...base].sort((a, b) => (a.fecha_fin < b.fecha_fin ? 1 : -1));
  check(getUltimoReciboElectrico(asc)?.id === 9 && getUltimoReciboElectrico(desc)?.id === 9, "getUltimoReciboElectrico → id 9 con array ASC y DESC");
  check(isPeriodoElectricoValido({ ...base[1], fecha_inicio: "2026-07-11T00:00:00", fecha_fin: "2026-08-10T00:00:00" }) === true, "isPeriodoElectricoValido acepta ISO con hora (30 días)");
  check(isPeriodoElectricoValido(base[2]) === false, "periodo de 14 días sigue siendo inválido");
  check(getUltimoReciboElectrico([base[2]]) === null, "sin periodos válidos → null");
}

console.log(`\nResultado: ${failures === 0 ? "TODOS LOS TESTS PASARON ✅" : `${failures} FALLOS ❌`}`);
process.exit(failures === 0 ? 0 : 1);
