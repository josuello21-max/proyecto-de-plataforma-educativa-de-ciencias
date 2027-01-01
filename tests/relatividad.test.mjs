import test from 'node:test'; import assert from 'node:assert/strict';
import * as R from '../js/modelos/relatividad.js';
const cerca = (a, b, t) => assert.ok(Math.abs(a - b) <= t, `${a} ≉ ${b} (±${t})`);

test('γ exacto', () => { assert.equal(R.gamma(0), 1); cerca(R.gamma(.6), 1.25, 1e-12); cerca(R.gamma(.8), 5 / 3, 1e-12); cerca(R.gamma(.99), 7.0888, 1e-3); cerca(R.gamma(.999), 22.366, 1e-3); });
test('viaje a Alfa Centauri a 0.8 c: 5.46 años en la Tierra, 3.28 en la nave', () => {
  const v = R.viaje(R.DESTINOS['Alfa Centauri'], .8); cerca(v.tTierra, 5.4625, 1e-9); cerca(v.tNave, 3.2775, 1e-9); cerca(v.L, 2.622, 1e-9); cerca(v.diferencia, 2.185, 1e-9);
  cerca(v.L, .8 * v.tNave, 1e-9);
});
test('sin velocidad no se llega', () => { const v = R.viaje(8.6, 0); assert.equal(v.tTierra, Infinity); assert.equal(v.diferencia, 0); });
test('radio de Schwarzschild: ≈ 2.95 km por masa solar', () => { cerca(R.radioSchwarzschild(1), 2.953, .005); cerca(R.radioSchwarzschild(10), 29.53, .05); });
test('dilatación gravitatoria', () => { cerca(R.factorGravitatorio(2), Math.SQRT1_2, 1e-12); cerca(R.factorGravitatorio(1.5), Math.sqrt(1 / 3), 1e-12); assert.ok(R.factorGravitatorio(20) > .97); });
test('aberración y Doppler: hacia adelante se junta y se vuelve azul', () => {
  assert.equal(R.aberrar(0, 0), 0); cerca(R.aberrar(0, .9), .9, 1e-12); cerca(R.aberrar(1, .5), 1, 1e-12); cerca(R.aberrar(-1, .5), -1, 1e-12);
  assert.ok(R.doppler(1, .6) > 1 && R.doppler(-1, .6) < 1); cerca(R.doppler(1, .6), 2, 1e-12);
});
test('la luz con b < 3√3/2 rs cae; con más, escapa desviada', () => {
  assert.ok(R.trazar(R.B_CRITICO - .03).cae); assert.ok(!R.trazar(R.B_CRITICO + .03).cae);
  assert.ok(R.trazar(R.B_CRITICO + .03).desvio > Math.PI, 'cerca del borde la luz da más de media vuelta');
});
test('lejos del agujero la desviación es la de Einstein: 2 rs / b', () => {
  for (const b of [50, 100]) cerca(R.trazar(b).desvio / (2 / b), 1, .04);
});
