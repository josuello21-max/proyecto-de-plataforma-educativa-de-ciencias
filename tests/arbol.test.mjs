import { test } from 'node:test'; import assert from 'node:assert/strict';
import { RAMAS, GRUPOS, radio, angulo, punto, ramasVisibles, rama, hito, fechaTexto } from '../js/modelos/arbol.js';

test('tres dominios y seis reinos', () => {
  assert.equal(Object.keys(GRUPOS).length, 6);
  assert.deepEqual([...new Set(Object.values(GRUPOS).map(g => g.dominio))].sort(), ['arqueas', 'bacterias', 'eucariotas']);
  for (const g of Object.keys(GRUPOS)) assert.ok(RAMAS.some(r => r.grupo === g), g);
});
test('cada rama nace de una madre que ya existía', () => {
  for (const r of RAMAS) { assert.ok(r.t1 > r.t0); if (r.padre) { const m = rama(r.padre); assert.ok(r.t0 >= m.t0 && r.t0 <= m.t1, r.id); } }
});
test('orden de las fechas', () => {
  assert.ok(rama('bac').t0 < rama('pro').t0 && rama('pro').t0 < rama('hon').t0 && rama('hon').t0 < rama('ins').t0);
  assert.equal(rama('pro').padre, 'arq'); assert.equal(rama('ave').padre, 'rep');
});
test('ramas visibles crecen con el tiempo', () => {
  assert.equal(ramasVisibles(-4000), 1); assert.equal(ramasVisibles(-3000), 3); assert.equal(ramasVisibles(0), RAMAS.length);
  let n = 0; for (let t = -4000; t <= 0; t += 10) { assert.ok(ramasVisibles(t) >= n); n = ramasVisibles(t); }
});
test('geometría: radio monótono y ramas hijas salen de la madre', () => {
  for (let t = -3990; t <= 0; t += 10) assert.ok(radio(t) >= radio(t - 10));
  for (const r of RAMAS) if (r.padre) { const a = punto(r.id, r.t0), b = punto(r.padre, r.t0); a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9)); assert.ok(Math.abs(angulo(r.id, r.t1)[0] - r.ang) < 1e-9); }
});
test('textos', () => { assert.match(hito(-1800), /eucariotas/); assert.equal(fechaTexto(0), 'hoy'); assert.match(fechaTexto(-.3), /300 mil/); assert.match(fechaTexto(-470), /470 millones/); });
