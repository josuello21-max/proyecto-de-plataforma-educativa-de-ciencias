import test from 'node:test'; import assert from 'node:assert/strict';
import * as P from '../js/modelos/giro.js';
const cerca = (a, b, t = 1e-12) => assert.ok(Math.abs(a - b) <= t, `${a} ≉ ${b} (±${t})`);

test('I = I₀ + 2 m r²', () => { cerca(P.inercia(0, 0), P.I0); cerca(P.inercia(1, 3), P.I0 + 2 * 3 * P.R_MAX ** 2); cerca(P.inercia(0, 3), P.I0 + 2 * 3 * P.R_MIN ** 2); });
test('con L constante, al cerrar los brazos ω sube en la misma proporción en que baja I', () => {
  const a = P.inercia(1, 4), c = P.inercia(0, 4), L = P.empujar(0);
  cerca(P.velAngular(L, c) / P.velAngular(L, a), a / c); cerca(P.velAngular(L, c) * c, L); cerca(P.velAngular(L, a) * a, L);
});
test('la energía L²/2I aumenta al cerrar (trabajo de los músculos) y vale ½Iω²', () => {
  const a = P.inercia(1, 4), c = P.inercia(0, 4); assert.ok(P.energia(6, c) > P.energia(6, a));
  cerca(P.energia(6, c), .5 * c * P.velAngular(6, c) ** 2); cerca(P.energia(6, c) / P.energia(6, a), a / c);
});
test('cada empujón suma L, con un máximo', () => { cerca(P.empujar(0), P.EMPUJE); let L = 0; for (let i = 0; i < 20; i++) L = P.empujar(L); cerca(L, P.L_MAX); });
test('rpm', () => cerca(P.rpm(2 * Math.PI), 60));
test('rampa: a = g senθ/(1+β) y gana la esfera, luego el cilindro y al final el aro', () => {
  cerca(P.aceleracion(0, 30), P.G / 2, 1e-9);
  for (const th of [5, 15, 30]) {
    const [e, c, a] = ['esfera', 'cilindro', 'aro'].map(k => P.tiempoBajada(P.BETA[k], th)); assert.ok(e < c && c < a);
    cerca(P.distancia(P.BETA.esfera, th, e), P.LARGO, 1e-9); cerca(a / c, Math.sqrt(2 / 1.5), 1e-12);
  }
  cerca(P.tiempoBajada(P.BETA.aro, 30), Math.sqrt(4 * 2 / (P.G * .5)), 1e-9);
});
