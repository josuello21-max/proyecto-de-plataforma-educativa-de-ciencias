import test from 'node:test'; import assert from 'node:assert/strict';
import * as C from '../js/modelos/cariotipo.js';

test('conteo exacto por caso', () => {
  assert.deepEqual(['46XX', '46XY', '47+21', '45X', '47XXY'].map(C.total), [46, 46, 47, 45, 47]);
  const n = (caso, t) => C.juego(caso).filter(c => c.tipo === t).length;
  assert.equal(n('47+21', '21'), 3); assert.equal(n('45X', 'X'), 1); assert.equal(n('45X', 'Y'), 0); assert.equal(n('47XXY', 'X'), 2); assert.equal(n('47XXY', 'Y'), 1); assert.equal(n('46XY', '1'), 2);
  for (const k in C.CASOS) assert.equal(new Set(C.juego(k).map(c => c.casilla)).size, 23);
});
test('no disyunción en I y en II', () => {
  assert.deepEqual(C.gametos('ninguna'), [23, 23, 23, 23]); assert.deepEqual(C.gametos('meiosis I'), [24, 24, 22, 22]); assert.deepEqual(C.gametos('meiosis II'), [23, 23, 24, 22]);
  assert.equal(C.distintos(C.gametos('meiosis I')), 4); assert.equal(C.distintos(C.gametos('meiosis II')), 2); assert.equal(C.distintos(C.gametos('ninguna')), 0);
  for (const f of ['ninguna', 'meiosis I', 'meiosis II']) assert.equal(C.gametos(f).reduce((a, b) => a + b), 92); // no se crea ni se pierde material
});
test('riesgo de trisomía 21 según la tabla AAFP 2000, interpolado en escala logarítmica', () => {
  for (const [e, n] of C.TABLA) assert.equal(C.riesgo21(e), n);
  assert.equal(C.riesgo21(25), Math.round(Math.sqrt(1600 * 1000))); for (let e = 21; e <= 45; e++) assert.ok(C.riesgo21(e) <= C.riesgo21(e - 1));
});
test('cada cromosoma tiene medidas y bandas coherentes y propias', () => {
  assert.equal(C.ORDEN.length, 24); const firmas = new Set();
  for (const t of C.ORDEN) { const c = C.CROMOSOMAS[t]; assert.ok(c.cen > 0 && c.cen < .52, t); firmas.add(JSON.stringify(c.bandas)); let fin = 0; for (const [a, b, i] of c.bandas) { assert.ok(a >= fin && b > a && b <= 1 && i > 0 && i <= 1, t); fin = b; } }
  assert.equal(firmas.size, 24);
  assert.ok(C.CROMOSOMAS[1].largo > C.CROMOSOMAS[2].largo && C.CROMOSOMAS[21].largo < C.CROMOSOMAS[22].largo);
  for (const t of C.ACROCENTRICOS) assert.ok(C.CROMOSOMAS[t].cen < .31);
});
test('textos respetuosos', () => { for (const k of Object.values(C.CASOS)) assert.ok(!/defect|anormal/i.test(k.diferencia)); assert.match(C.CASOS['47+21'].diferencia, /persona con síndrome de Down/); });
