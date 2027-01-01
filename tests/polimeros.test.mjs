import { test } from 'node:test'; import assert from 'node:assert/strict';
import * as P from '../js/modelos/polimeros.js';
const casi = (a, b, e = .05) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('masas por monómero', () => {
  casi(P.masaMonomero('etileno'), 28.05); casi(P.masaMonomero('cloruro de vinilo'), 62.5); casi(P.masaMonomero('estireno'), 104.15); casi(P.masaMonomero('ácido láctico'), 90.08);
});
test('masa de la cadena: adición y condensación', () => {
  casi(P.masa('etileno', 10), 280.5, .1); casi(P.masa('estireno', 60), 60 * 104.15, .5);
  casi(P.masa('ácido láctico', 10), 10 * 72.06 + 18.02, .1); // pierde agua al unirse
});
test('estados según la temperatura', () => {
  assert.equal(P.estadoFisico('etileno', 40, 0, 25), 'flexible'); assert.equal(P.estadoFisico('estireno', 40, 0, 25), 'rígido');
  assert.equal(P.estadoFisico('cloruro de vinilo', 40, 0, 25), 'rígido'); assert.equal(P.estadoFisico('ácido láctico', 40, 0, 25), 'rígido');
  assert.equal(P.estadoFisico('etileno', 40, 0, 180), 'fundido'); assert.equal(P.estadoFisico('etileno', 40, 0, -150), 'rígido'); assert.equal(P.estadoFisico('ácido láctico', 40, 0, 100), 'flexible');
});
test('Tg aproximadas, cadenas cortas más blandas', () => {
  casi(P.tg('estireno', 60), 97.5); casi(P.tg('etileno', 60), -112.5); assert.ok(P.tg('estireno', 4) < P.tg('estireno', 40)); assert.equal(P.estadoFisico('etileno', 2, 0, 25), 'fundido');
});
test('entrecruzado no funde y es elástico', () => {
  assert.equal(P.estadoFisico('etileno', 40, .4, 200), 'flexible'); assert.equal(P.elastico('etileno', 40, .4, 25), true);
  assert.equal(P.elastico('etileno', 40, 0, 25), false); assert.equal(P.elastico('etileno', 40, 1, 25), false); assert.equal(P.elastico('estireno', 40, .4, 25), false);
});
test('solo el PLA es biodegradable', () => { for (const m in P.MONOMEROS) assert.equal(P.biodegradable(m), m === 'ácido láctico'); assert.equal(P.biodegradable('ácido láctico', .8), false); });
test('estirar: plástico queda deformado, elástico vuelve, rígido se rompe', () => {
  assert.ok(P.estiramiento('etileno', 40, 0, 25, 1).queda > 0); assert.equal(P.estiramiento('etileno', 40, .4, 25, 1).queda, 0);
  assert.equal(P.estiramiento('estireno', 40, 0, 25, .8).rota, true); assert.equal(P.estiramiento('estireno', 40, 0, 25, .2).rota, false);
});
test('rigidez disminuye al calentar', () => {
  let a = 2; for (let T = -50; T <= 200; T += 5) { const r = P.rigidez('estireno', 40, 0, T); assert.ok(r <= a + 1e-9 && r > 0 && r <= 1); a = r; }
  assert.ok(P.rigidez('estireno', 40, .4, 200) > P.rigidez('estireno', 40, 0, 200));
});
test('muestra: las cadenas se cuentan y el entrecruzamiento las une', () => {
  const a = P.muestra(20, 0), b = P.muestra(20, .3), c = P.muestra(20, 1);
  assert.equal(a.nCadenas, 12); assert.equal(a.moleculas, 12); assert.equal(a.pos.length, 240); assert.equal(a.enlaces.length, 0);
  assert.ok(b.enlaces.length > 0 && b.moleculas < a.moleculas); assert.ok(c.enlaces.length > b.enlaces.length && c.moleculas <= b.moleculas);
  assert.equal(P.muestra(2, 0).nCadenas, 120); assert.equal(P.muestra(60, 0).nCadenas, 4);
  for (const p of c.pos) assert.ok(Math.abs(p[0]) <= 1.06 && Math.abs(p[1]) <= .86 && Math.abs(p[2]) <= .86);
});
