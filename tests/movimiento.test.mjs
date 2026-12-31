import test from 'node:test'; import assert from 'node:assert/strict';
import * as M from '../js/modelos/movimiento.js';

test('con 5 kg a 90° e inserción a 4 cm el bíceps hace unas 10 veces el peso', () => {
  const f = M.fuerzas(90, 5, 4); assert.ok(f.razon > 9.5 && f.razon < 10.5, `${f.razon}`); assert.ok(f.Fbiceps > 470 && f.Fbiceps < 510); assert.ok(Math.abs(f.Fcarga - 49.05) < 1e-9);
});
test('los momentos se equilibran en todo el recorrido', () => {
  for (let a = 10; a <= 140; a += 10) for (const ins of [3, 5, 7]) { const f = M.fuerzas(a, 8, ins); assert.ok(Math.abs(f.Fbiceps * ins / 100 * M.senoTendon(a, ins) - (8 * .35 + 1.5 * .16) * M.G * Math.sin(a * Math.PI / 180)) < 1e-9); }
});
test('más inserción, menos fuerza; más carga, más fuerza', () => {
  for (let i = 3; i < 7; i++) assert.ok(M.fuerzas(90, 5, i + 1).Fbiceps < M.fuerzas(90, 5, i).Fbiceps);
  assert.ok(M.fuerzas(90, 10, 4).Fbiceps > M.fuerzas(90, 5, 4).Fbiceps);
});
test('el bíceps y el sarcómero se acortan al flexionar', () => {
  for (let a = 10; a < 140; a += 10) { assert.ok(M.largoBiceps(a + 10) < M.largoBiceps(a)); assert.ok(M.sarcomero(a + 10) < M.sarcomero(a)); }
  assert.ok(M.sarcomero(10) < 2.71 && M.sarcomero(140) > 2.0);
});
test('flexionar cuenta una repetición y vuelve al ángulo inicial', () => {
  const s = M.crearBrazo(); assert.ok(M.flexionar(s)); assert.equal(M.flexionar(s), false);
  for (let i = 0; i < 200; i++) M.paso(s, .05);
  assert.equal(s.repeticiones, 1); assert.equal(s.anim, null); assert.ok(Math.abs(s.angulo - 90) < .01);
});
test('a mano: de ≤40° a ≥110° suma una repetición', () => {
  const s = M.crearBrazo(); M.mover(s, 120); assert.equal(s.repeticiones, 0); M.mover(s, 30); M.mover(s, 120); M.mover(s, 130); assert.equal(s.repeticiones, 1);
});
test('quién trabaja: bíceps con carga; sin carga, tríceps al estirar y ninguno al colgar', () => {
  const s = M.crearBrazo(); assert.equal(M.activo(s), 'bíceps'); M.mover(s, 30); assert.equal(M.activo(s), 'bíceps');
  s.carga = 0; M.mover(s, 20); assert.equal(M.activo(s), 'tríceps'); assert.equal(M.estadoBrazo(s).Fbiceps, 0);
  M.mover(s, 10); for (let i = 0; i < 60; i++) M.paso(s, .05); assert.equal(M.activo(s), 'ninguno');
  M.mover(s, 90); assert.equal(M.activo(s), 'bíceps');
});
