import test from 'node:test'; import assert from 'node:assert/strict';
import * as N from '../js/modelos/nucleo.js';

test('vidas medias de la tabla', () => { assert.equal(N.ISOTOPOS.C14.vida, 5730); assert.equal(N.ISOTOPOS.I131.vida, 8.02); assert.equal(N.ISOTOPOS.Co60.vida, 5.27); assert.equal(N.ISOTOPOS.U238.vida, 4.468e9); assert.equal(N.edad('C14', 2), 11460); });
test('tras n vidas medias queda 2^-n dentro del error estadístico (5 sigma)', () => {
  const M = 40000, t = N.muestra(M, 7);
  for (const n of [0, 1, 2, 3, 5]) { const p = N.teorica(n), s = Math.sqrt(M * p * (1 - p)); assert.ok(Math.abs(N.quedan(t, n) - M * p) <= 5 * s + 1e-9, `n=${n}: ${N.quedan(t, n)}`); }
  for (const s of [1, 2, 3, 4]) { const m = N.muestra(800, s); assert.ok(Math.abs(N.quedan(m, 1) - 400) < 5 * Math.sqrt(200)); }
});
test('el decaimiento es reproducible con la semilla y monótono', () => {
  assert.deepEqual(N.muestra(50, 3), N.muestra(50, 3)); assert.notDeepEqual(N.muestra(50, 3), N.muestra(50, 4));
  const t = N.muestra(200, 9); let a = 201; for (let v = 0; v <= 10; v += .5) { const q = N.quedan(t, v); assert.ok(q <= a); a = q; }
});
test('blindaje: papel detiene alfa, aluminio detiene beta, el plomo solo atenúa gamma', () => {
  assert.ok(N.pasa('alfa', 'papel') < .01); assert.ok(N.pasa('beta', 'papel') > .5); assert.ok(N.pasa('beta', 'aluminio') < .01);
  assert.ok(N.pasa('gamma', 'papel') > .99); assert.ok(N.pasa('gamma', 'aluminio') > .85); const g = N.pasa('gamma', 'plomo'); assert.ok(g > .02 && g < .1);
  for (const r of ['alfa', 'beta', 'gamma']) assert.equal(N.pasa(r, 'nada'), 1);
});
test('cadena: subcrítica se apaga, crítica se mantiene, supercrítica crece hasta el tope', () => {
  const corre = (barras, g = 20) => { const c = N.iniciar(N.cadena()); for (let i = 0; i < g; i++) N.generacion(c, N.factorK(barras)); return c; };
  assert.equal(corre(1).n, 0); assert.ok(corre(1).fisiones < 12);
  const e = corre(.5); assert.equal(e.n, 4); assert.equal(e.fisiones, 80); assert.ok(N.critico(N.factorK(.5)));
  assert.equal(corre(0).n, N.TOPE); assert.ok(corre(0).tope); assert.ok(!N.critico(N.factorK(.3)));
});
