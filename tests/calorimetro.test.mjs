import test from 'node:test'; import assert from 'node:assert/strict';
import { REACCIONES, calorimetria, energiaActivacion, duracion, avance } from '../js/modelos/calorimetro.js';
const cerca = (a, b, t = 1e-6) => assert.ok(Math.abs(a - b) <= t, `${a} ≉ ${b}`);

test('entalpías conocidas', () => {
  const v = Object.values(REACCIONES).map(r => r.dH); assert.deepEqual(v, [-890, 25.7, -57, -65]);
});
test('q = m·c·ΔT', () => {
  const r = calorimetria('neutralización', .1, 200); cerca(r.q, 5.7); cerca(r.dT, 5700 / (200 * 4.18)); assert.ok(r.exo && !r.hierve);
  const e = calorimetria('disolver nitrato de amonio', .2, 100); cerca(e.q, -5.14); assert.ok(e.dT < -12 && e.dT > -13 && !e.exo && !e.congela);
  cerca(e.q, 100 * 4.18 * e.dT / 1000, 1e-9);
});
test('el doble de agua, la mitad de cambio; el doble de moles, el doble', () => {
  const a = calorimetria('cal y agua', .1, 200), b = calorimetria('cal y agua', .1, 400), c = calorimetria('cal y agua', .2, 200);
  cerca(a.dT, 2 * b.dT); cerca(c.dT, 2 * a.dT);
});
test('hierve y congela en los extremos', () => {
  const r = calorimetria('combustión del metano', .5, 100); assert.ok(r.hierve); assert.equal(r.Tf, 100);
  const e = calorimetria('disolver nitrato de amonio', .5, 50); assert.ok(e.congela); assert.equal(e.Tf, 0);
});
test('el catalizador baja Ea, acelera y no cambia ΔH', () => {
  assert.ok(energiaActivacion('combustión del metano', true) < energiaActivacion('combustión del metano', false));
  assert.equal(energiaActivacion('neutralización', true), energiaActivacion('neutralización', false));
  assert.ok(duracion('combustión del metano', true) < duracion('combustión del metano', false));
  for (const r of Object.values(REACCIONES)) assert.ok(r.ea >= Math.max(0, r.dH), 'la barrera supera a los productos');
  assert.equal(avance(0, 5), 0); assert.equal(avance(9, 5), 1); cerca(avance(2.5, 5), .5);
});
