import test from 'node:test'; import assert from 'node:assert/strict';
import * as S from '../js/modelos/sismo.js';

test('energía: un grado más de magnitud es ~31.6 veces más', () => {
  assert.equal(S.energia(4), 10 ** 10.8); assert.ok(Math.abs(S.energia(7) / S.energia(6) - 31.62) < .01);
});
test('las ondas P llegan antes; el intervalo crece con la distancia', () => {
  assert.ok(Math.abs(S.tPS(100) - (100 / 3.5 - 100 / 6)) < 1e-9); assert.ok(S.tPS(100) > 11.8 && S.tPS(100) < 12);
  assert.equal(S.tPS(200), 2 * S.tPS(100));
});
test('intensidad: sube con la magnitud y el relleno, baja con la distancia, entre I y XII', () => {
  assert.ok(S.intensidad(7, 30, 'roca') > S.intensidad(5, 30, 'roca'));
  assert.ok(S.intensidad(6, 10, 'roca') > S.intensidad(6, 150, 'roca'));
  assert.ok(S.intensidad(6, 30, 'relleno') > S.intensidad(6, 30, 'roca'));
  for (const M of [4, 8]) for (const d of [10, 200]) { const I = S.intensidad(M, d, 'relleno'); assert.ok(I >= 1 && I <= 12); }
});
test('resonancia: periodo ≈ 0.1·pisos coincide con el del suelo', () => {
  assert.equal(S.periodo(10), 1); assert.ok(S.resonancia(10, 'relleno')); assert.ok(S.resonancia(3, 'roca'));
  assert.ok(!S.resonancia(10, 'roca')); assert.ok(!S.resonancia(3, 'relleno')); assert.ok(!S.resonancia(20, 'relleno'));
});
test('daño: la resonancia empeora, el refuerzo ayuda y siempre va de 0 a 1', () => {
  assert.ok(S.dano(6.5, 30, 'relleno', 10, false) > .8);
  assert.ok(S.dano(6.5, 30, 'relleno', 10, true) < .45);
  assert.ok(S.dano(6.5, 30, 'roca', 10, false) < .25);
  assert.ok(S.dano(6.5, 30, 'relleno', 10, false) > S.dano(6.5, 30, 'relleno', 3, false));
  assert.equal(S.dano(4, 200, 'roca', 5, false), 0);
  for (let M = 4; M <= 8; M += .5) for (let p = 1; p <= 20; p++) for (const s of ['roca', 'relleno']) { const d = S.dano(M, 10, s, p, false); assert.ok(d >= 0 && d <= 1 && S.dano(M, 10, s, p, true) <= d); }
});
