import { test } from 'node:test'; import assert from 'node:assert/strict';
import { balance, curvaViento, barriosEncendidos, INICIAL, MAX, BARRIOS } from '../js/modelos/energia.js';
const cerca = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('curva de viento: mínimo 3, cúbica, tope y corte a 25 m/s', () => {
  assert.equal(curvaViento(0), 0); assert.equal(curvaViento(2.9), 0); assert.ok(curvaViento(3) > 0);
  cerca(curvaViento(8) / curvaViento(4), 8); assert.equal(curvaViento(12), 1); assert.equal(curvaViento(20), 1); assert.equal(curvaViento(25), 0);
});
test('cada fuente depende de su recurso', () => {
  cerca(balance({ ...INICIAL, sol: 0 }).pSolar, 0); cerca(balance({ ...INICIAL, solar: 1, sol: 1 }).pSolar, MAX.solar);
  assert.ok(balance({ ...INICIAL, lluvia: 0 }).pHidro < balance({ ...INICIAL, lluvia: 1 }).pHidro);
  cerca(balance({ ...INICIAL, viento: 25 }).pEolica, 0);
  cerca(balance({ ...INICIAL, termica: 1 }).pTermica, MAX.termica); cerca(balance({ ...INICIAL, termica: 1 }).co2, 140);
});
test('balance, cubierto y renovable', () => {
  const b = balance(INICIAL); cerca(b.generado, b.pSolar + b.pEolica + b.pHidro + b.pTermica); cerca(b.demandaMW, 210);
  assert.ok(b.cubierto > .6 && b.cubierto < .9 && !b.encendida); assert.ok(barriosEncendidos(b) > 3 && barriosEncendidos(b) < 5);
  const n = balance({ ...INICIAL, solar: 0, eolica: 0, hidro: 0, termica: 0 }); cerca(n.generado, 0); cerca(n.renovable, 0); cerca(n.cubierto, 0);
  const t = balance({ ...INICIAL, solar: 0, eolica: 0, hidro: 0, termica: 1, demanda: 0 }); cerca(t.renovable, 0); assert.ok(t.encendida); assert.equal(barriosEncendidos(t), BARRIOS); assert.ok(t.sobra > 0);
});
test('se puede cubrir la demanda media de noche solo con renovables', () => {
  const b = balance({ ...INICIAL, sol: 0, eolica: 1, hidro: 1, termica: 0, viento: 13, lluvia: .9 });
  assert.ok(b.encendida); cerca(b.renovable, 100); cerca(b.co2, 0);
});
test('con todo al máximo y demanda máxima alcanza', () => { assert.ok(balance({ solar: 1, eolica: 1, hidro: 1, termica: 1, sol: 1, viento: 14, lluvia: 1, demanda: 1 }).encendida); });
