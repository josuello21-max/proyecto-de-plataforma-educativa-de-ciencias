import test from 'node:test'; import assert from 'node:assert/strict';
import { SUSTANCIAS, estadoFisico, conduce, golpear, amplitud, red } from '../js/modelos/cristales.js';

const vecinosDe = (r, i, t) => r.enlaces.filter(([a, b, k]) => (a === i || b === i) && (!t || k === t)).length;
const d = (a, b) => Math.hypot(...a.p.map((v, k) => v - b.p[k]));

test('puntos de fusión y estado físico', () => {
  assert.equal(SUSTANCIAS.sal.fusion, 1074); assert.equal(SUSTANCIAS.cobre.fusion, 1358); assert.equal(SUSTANCIAS.hielo.fusion, 273);
  assert.equal(estadoFisico('sal', 1073), 'sólido'); assert.equal(estadoFisico('sal', 1074), 'líquido');
  assert.equal(estadoFisico('hielo', 300), 'líquido'); assert.equal(estadoFisico('hielo', 400), 'gas');
  assert.equal(estadoFisico('diamante', 3800), 'sólido'); assert.equal(estadoFisico('grafito', 3900), 'gas');
});
test('solo conducen las cargas que pueden moverse', () => {
  assert.equal(conduce('sal', 300), false); assert.equal(conduce('sal', 1200), true);
  assert.equal(conduce('grafito', 300), true); assert.equal(conduce('diamante', 300), false);
  assert.equal(conduce('cobre', 300), true); assert.equal(conduce('cobre', 1500), true); assert.equal(conduce('hielo', 200), false);
});
test('un golpe rompe lo frágil y deforma el metal', () => {
  for (const s of ['sal', 'diamante', 'grafito', 'hielo']) assert.equal(golpear(s, 250).rompio, true, s);
  assert.deepEqual(golpear('cobre', 300), { efecto: 'deforma', rompio: false }); assert.equal(golpear('sal', 2000).rompio, false);
  assert.ok(SUSTANCIAS.diamante.dureza === 10 && amplitud(0) === 0 && amplitud(1200) > amplitud(300));
});
test('NaCl: vecinos alternados, carga neutra, 6 vecinos en el interior', () => {
  const r = red('sal'); assert.equal(r.atomos.filter(a => a.el === 'Na').length, r.atomos.filter(a => a.el === 'Cl').length);
  for (const [i, j] of r.enlaces) assert.notEqual(r.atomos[i].el, r.atomos[j].el);
  assert.equal(Math.max(...r.atomos.map((_, i) => vecinosDe(r, i))), 6);
  // empieza como la celda 3×3×3 y crece hasta 4×4×4
  const ini = r.atomos.slice(0, r.inicial); assert.equal(r.inicial, 27);
  for (let k = 0; k < 3; k++) assert.equal(new Set(ini.map(a => a.p[k].toFixed(3))).size, 3);
});
test('diamante tetraédrico, grafito de 3 vecinos en capas, cobre de 12', () => {
  const di = red('diamante'), n = di.atomos.map((_, i) => vecinosDe(di, i)); assert.equal(Math.max(...n), 4); assert.ok(Math.min(...n) >= 1);
  const g = red('grafito'); assert.equal(Math.max(...g.atomos.map((_, i) => vecinosDe(g, i))), 3);
  for (const [i, j] of g.enlaces) assert.equal(g.atomos[i].capa, g.atomos[j].capa);
  assert.ok(g.separacion > 2.2 * g.paso);
  const c = red('cobre'); assert.equal(Math.max(...c.atomos.map((_, i) => vecinosDe(c, i))), 12);
});
test('hielo Ih: 4 vecinos, 2 H por oxígeno y un solo H por puente', () => {
  const r = red('hielo'), O = r.atomos.map((a, i) => [a, i]).filter(([a]) => a.el === 'O');
  assert.equal(r.atomos.length, 3 * O.length);
  for (const [, i] of O) { assert.equal(vecinosDe(r, i, 'oh'), 2); assert.ok(vecinosDe(r, i, 'h') <= 2, 'recibe como máximo 2'); }
  let cuatro = 0; for (const [a] of O) { const k = O.filter(([b]) => b !== a && Math.abs(d(a, b) - r.paso) < .05).length; assert.ok(k <= 4); if (k === 4) cuatro++; } assert.ok(cuatro > 5);
});
