import test from 'node:test'; import assert from 'node:assert/strict';
import * as T from '../js/modelos/tejidos.js';

test('campo visible ≈ 18 mm / aumento total', () => {
  assert.equal(T.campo(40), 450); assert.equal(T.campo(100), 180); assert.equal(T.campo(400), 45); assert.equal(T.campo(1000), 18);
  for (let a = 50; a <= 1000; a += 10) assert.ok(T.campo(a) < T.campo(a - 10));
});
test('el foco correcto depende del aumento y el margen se estrecha', () => {
  assert.ok(T.focoCorrecto(1000) > T.focoCorrecto(40) + .15);
  assert.ok(T.tolerancia(1000) < T.tolerancia(400) && T.tolerancia(400) < T.tolerancia(40));
  assert.ok(T.nitido(100, .5)); assert.ok(!T.nitido(100, .3)); assert.ok(!T.nitido(1000, .5)); assert.ok(T.nitido(1000, .64));
});
test('todos los aumentos se pueden enfocar con pasos de 0.01', () => {
  for (let a = 40; a <= 1000; a += 10) assert.ok(Array.from({ length: 101 }, (_, i) => i / 100).some(f => T.nitido(a, f)), String(a));
});
test('el desenfoque es nulo al enfocar y crece al alejarse', () => {
  assert.equal(T.desenfoque(400, T.focoCorrecto(400)), 0);
  assert.ok(T.desenfoque(400, .7) > T.desenfoque(400, .63)); assert.ok(T.desenfoque(400, 0) <= .06);
});
test('objetivos del revólver y barra de escala', () => {
  assert.equal(T.objetivo(40), 4); assert.equal(T.objetivo(100), 10); assert.equal(T.objetivo(400), 40); assert.equal(T.objetivo(1000), 100);
  for (const a of [40, 100, 400, 1000]) assert.ok(T.barra(a) <= T.campo(a) / 3);
});
test('cuatro tejidos con su función', () => { assert.deepEqual(T.ORDEN, ['epitelial', 'conectivo', 'muscular', 'nervioso']); for (const k of T.ORDEN) assert.ok(T.TEJIDOS[k].funcion.length > 20); });
