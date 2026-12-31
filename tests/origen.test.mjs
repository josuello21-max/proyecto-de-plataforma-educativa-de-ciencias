import test from 'node:test'; import assert from 'node:assert/strict';
import * as O from '../js/modelos/origen.js';
const cerca = (a, b, t) => assert.ok(Math.abs(a - b) <= t, `${a} ≉ ${b} (±${t})`);

test('el momento angular se conserva: al encogerse a la décima parte gira 100 veces más rápido', () => {
  for (const [g, m] of [[.2, .5], [.5, 1], [1, 2]]) {
    for (const r of [10000, 1000, 100]) cerca(O.omega(r / 10, g, m) / O.omega(r, g, m), 100, 1e-9);
    for (const r of [10000, 370]) cerca(O.omega(r, g, m) * (r * O.UA) ** 2 / O.momento(g, m), 1, 1e-12);
  }
});
test('el radio del disco es el de la órbita circular con ese momento angular', () => {
  const R = O.radioDisco(.5, 1) * O.UA, v = Math.sqrt(O.G * O.MSOL / R); cerca(v * R / O.momento(.5, 1), 1, 1e-12);
  assert.equal(O.radioDisco(0, 1), 0); assert.equal(O.periodoGiro(1000, 0, 1), Infinity);
  cerca(O.periodoGiro(O.R0, .5, 1), 10, 2); // una nube típica da una vuelta en ~10 Ma
});
test('la línea de hielo crece como la raíz de la luminosidad', () => {
  cerca(O.lineaHielo(1), 2.7, 1e-12);
  for (const m of [.5, .8, 1.5, 2]) cerca(O.lineaHielo(m) / Math.sqrt(O.luminosidad(m)), 2.7, 1e-12);
  assert.ok(O.lineaHielo(2) > O.lineaHielo(1) && O.lineaHielo(.5) < 1);
});
test('las etapas avanzan en orden', () => {
  assert.deepEqual([0, .9, 1, 4.9, 5, 29.9, 30, 100].map(O.etapa), ['nube', 'nube', 'disco', 'disco', 'planetesimales', 'planetesimales', 'planetas', 'planetas']);
});
test('el Sol enciende hacia los 40 Ma; con más masa antes y con 0.5 soles no dentro de 100 Ma', () => {
  assert.ok(!O.encendida(39, 1) && O.encendida(40, 1)); assert.ok(O.encendida(10, 2)); assert.ok(!O.encendida(100, .5));
});
test('planetas: 8 como el nuestro; sin giro ninguno; los gigantes nacen antes', () => {
  assert.equal(O.planetas(100, .5, 1).length, 8); assert.equal(O.planetas(100, 0, 1).length, 0); assert.equal(O.planetas(4, .5, 1).length, 0);
  const g = O.planetas(10, .5, 1); assert.equal(g.length, 4); assert.ok(g.every(p => p.a > O.lineaHielo(1)));
  assert.ok(O.planetas(100, .2, 1).length < 8);
});
test('el choque gigante exige tiempo, disco y planeta rocoso a 1 UA', () => {
  assert.equal(O.porQueNoChoca(50, .5, 1), ''); assert.equal(O.porQueNoChoca(20, .5, 1), 'tiempo');
  assert.equal(O.porQueNoChoca(50, 0, 1), 'giro'); assert.equal(O.porQueNoChoca(50, .5, .5), 'masa');
});
