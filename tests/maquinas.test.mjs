import test from 'node:test'; import assert from 'node:assert/strict';
import { G, ALTURA, calcular, fuerzaNecesaria, velocidadMano, elevacion, avanzar, etaPolea } from '../js/modelos/maquinas.js';

const cerca = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const base = { masa: 100, brazo: 2, poleas: 4, angulo: 30, roce: .2 };

test('palanca: ventaja mecánica ideal = brazo / 0.8', () => {
  for (const brazo of [.5, .8, 2, 4]) cerca(calcular({ ...base, maquina: 'palanca', brazo }).VM, brazo / .8, 1e-9);
});
test('polipasto sin pérdidas con 4 tramos pide 1/4 del peso', () => {
  cerca(fuerzaNecesaria({ ...base, maquina: 'polea', roce: 0 }), 100 * G / 4);
  assert.equal(etaPolea(.2), .95);
  cerca(fuerzaNecesaria({ ...base, maquina: 'polea' }), 100 * G / (4 * .95 ** 4));
});
test('plano inclinado: F = mg(sen θ + μ cos θ)', () => {
  cerca(fuerzaNecesaria({ ...base, maquina: 'plano', roce: 0 }), 100 * G / 2, 1e-9);
  cerca(fuerzaNecesaria({ ...base, maquina: 'plano', roce: .3 }), 100 * G * (.5 + .3 * Math.cos(Math.PI / 6)), 1e-9);
});
test('conservación: el trabajo de entrada nunca es menor que el de salida y eficiencia ≤ 1', () => {
  for (const maquina of ['palanca', 'polea', 'plano']) for (const masa of [20, 150, 300]) for (const roce of [0, .25, .5]) for (const brazo of [.5, 4]) for (const poleas of [1, 6]) for (const angulo of [5, 60]) {
    const c = calcular({ maquina, masa, roce, brazo, poleas, angulo });
    assert.ok(c.We >= c.Ws - 1e-6, maquina); assert.ok(c.eficiencia <= 1 && c.eficiencia > 0);
    cerca(c.Ws, masa * G * ALTURA[maquina], 1e-6);
  }
});
test('sin roce, lo que se gana en fuerza se pierde en distancia', () => {
  for (const maquina of ['palanca', 'polea', 'plano']) { const c = calcular({ ...base, maquina, roce: 0 }); cerca(c.We, c.Ws, 1e-6); cerca(c.d / c.h, c.VM, 1e-9); }
});
test('con menos fuerza de la necesaria no sube', () => {
  const p = { ...base, maquina: 'plano' }, s = elevacion(); s.activa = true;
  avanzar(s, p, fuerzaNecesaria(p) - 1, .1); assert.equal(s.u, 0); assert.equal(s.subio, false);
});
test('subida completa: velocidad finita, potencia = trabajo / tiempo', () => {
  const p = { ...base, maquina: 'polea' }, F = 500, s = elevacion(); s.activa = true;
  let n = 0; while (s.activa && n < 10000) { avanzar(s, p, F, 1 / 60); n++; }
  const c = calcular(p); assert.ok(s.subio); cerca(s.We, c.We, 1e-6); cerca(s.Ws, c.Ws, 1e-6);
  cerca(s.potencia, s.We / s.t, 1e-9); cerca(s.t, c.d / velocidadMano(F, c.Fnec), 1e-6);
  assert.ok(s.potencia > 0 && s.potencia < 2000);
});
