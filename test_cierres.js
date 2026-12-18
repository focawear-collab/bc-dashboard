// Control de los cierres antes de publicar:  node test_cierres.js
// Lee const BASE y el bloque de cálculo de index.html y falla si algo no cuadra.
const fs = require('fs'), assert = require('assert');
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const base = html.match(/const BASE = \[[\s\S]*?\n\];/);
assert(base, 'No se encontró const BASE (el portal también lo lee con ese nombre)');
const calc = html.match(/\/\*CALC\*\/([\s\S]*?)\/\*FIN-CALC\*\//);
assert(calc, 'No se encontró el bloque de cálculo');
const justo = html.match(/const JUSTO = \{[\s\S]*?\n\};/);
assert(justo, 'No se encontró const JUSTO (venta de Justo para verificar los cierres)');
const { BASE, JUSTO, f } = new Function(base[0] + justo[0] + calc[1] +
  ';return {BASE, JUSTO, f:{partes,venta,gan,ganPct,pct,meta,prom6,alertas,idxAnio,verificacion,anioContraAnio,efectoGanancia,oportunidades,buenosMalos,TOL_MAX}};')();

let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const CAMPOS = ['mes','bc1v','bc2v','bc1c','bc2c','bc1g','bc2g','bc1p','bc2p','bc1d','bc2d','bc1r','bc2r'];
const vistos = new Set(); let ant = null;
BASE.forEach((d) => {
  CAMPOS.forEach((k) => ok(k in d, `${d.mes}: falta el campo ${k}`));
  const p = f.partes(d);
  ok(p.m >= 0 && p.y >= 2025, `${d.mes}: nombre de mes inválido (formato "Noviembre 2026")`);
  ok(!vistos.has(d.mes), `${d.mes}: mes repetido`); vistos.add(d.mes);
  if (ant) ok(p.y * 12 + p.m === ant.y * 12 + ant.m + 1, `${d.mes}: no sigue al mes anterior (falta o sobra un mes)`);
  ant = p;
  ok(d.bc1v > 50e6 && d.bc1v < 400e6, `${d.mes}: venta BC1 fuera de rango (¿en pesos, con IVA?)`);
  ok(d.bc2v === 0 || (d.bc2v > 15e6 && d.bc2v < 200e6), `${d.mes}: venta BC2 fuera de rango`);
  for (const l of [1, 2]) {
    const v = d[`bc${l}v`], g = d[`bc${l}g`];
    ok(typeof g === 'number' && Math.abs(g) < v * 0.4 + 1, `${d.mes}: ganancia BC${l} no es creíble frente a la venta`);
    for (const [k, lo, hi] of [['c', 15, 45], ['p', 15, 50], ['d', 2, 25]]) {
      const x = d[`bc${l}${k}`];
      ok(x === null || (x >= lo && x <= hi), `${d.mes}: bc${l}${k} = ${x} fuera de ${lo}–${hi}% (¿porcentaje o fracción?)`);
    }
  }
});
// Cálculos: ganancia % sobre venta con IVA y meta Modelo D
const i = BASE.findIndex((d) => d.mes === 'Octubre 2026');
ok(Math.abs(f.ganPct(BASE[i], 0) - 9.9) < 0.05, 'Ganancia % BC1 oct-2026 debe ser 9,9% (informe)');
ok(Math.abs(f.ganPct(BASE[i], 1) - 15.9) < 0.05, 'Ganancia % BC2 oct-2026 debe ser 15,9% (informe)');
const esperada = Math.max(BASE[i - 1].bc1v * 1.04, BASE[f.idxAnio(BASE, i)].bc1v * 1.10);
ok(Math.abs(f.meta(BASE, i, 0) - esperada) < 1, 'Meta Modelo D BC1 mal calculada');
ok(f.meta(BASE, 0, 0) === null, 'El primer mes no tiene meta');
BASE.forEach((_, j) => ok(Array.isArray(f.alertas(BASE, j)), 'alertas() falla en ' + BASE[j].mes));
// Verificación contra Justo: todo mes desde septiembre 2025 debe traer su venta de Justo
const V = f.verificacion(BASE, JUSTO), desde = BASE.findIndex((d) => d.mes === 'Septiembre 2025');
V.forEach((r, j) => {
  if (j >= desde) ok(r.con, `${r.mes}: falta la venta de Justo en JUSTO.meses (se usa para verificar el cierre)`);
  r.loc.forEach((c, l) => { if (c) ok(Math.abs(c.dif) <= f.TOL_MAX, `${r.mes}: la venta BC${l + 1} del cierre difiere ${c.dif.toFixed(2)}% de Justo (máximo ${f.TOL_MAX}%)`); });
});
// Análisis: no debe fallar en ningún mes y el efecto venta + margen debe sumar el cambio de ganancia
BASE.forEach((_, j) => {
  f.oportunidades(BASE, j); f.buenosMalos(BASE, j, 0); f.buenosMalos(BASE, j, 1); f.anioContraAnio(BASE, j, 2);
  for (const l of [0, 1]) { const e = f.efectoGanancia(BASE, j, l); if (e) ok(Math.abs(e.volumen + e.margen - e.total) < 1, `${BASE[j].mes}: el efecto venta + margen no suma el cambio de ganancia`); }
});
ok(!/localStorage/.test(html.replace(/\/\/.*$/gm, '')), 'No se guardan meses en el navegador');
console.log(`OK — ${BASE.length} meses (${BASE[0].mes} a ${BASE[BASE.length - 1].mes}), ${n} controles`);
