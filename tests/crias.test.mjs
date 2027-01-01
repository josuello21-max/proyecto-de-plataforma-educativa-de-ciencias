import test from 'node:test'; import assert from 'node:assert/strict';
import { ANIMALES, etapaDe, fraccionHembras, fraccionAlMar, diasIncubacion, PIVOTE } from '../js/modelos/crias.js';

test('la temperatura decide el sexo: pivote cerca de 30–31 °C y curva creciente', () => {
  assert.ok(PIVOTE >= 30 && PIVOTE <= 31); assert.equal(fraccionHembras(PIVOTE), .5);
  assert.ok(fraccionHembras(28) < .05); assert.ok(fraccionHembras(33) > .95);
  for (let T = 24; T < 34; T += .5) assert.ok(fraccionHembras(T + .5) > fraccionHembras(T));
});
test('la incubación dura unos 50 días y se acorta con el calor', () => {
  assert.equal(diasIncubacion(30), 50); assert.ok(diasIncubacion(33) < diasIncubacion(27));
});
test('las luces artificiales reducen las crías que llegan al mar', () => { assert.ok(fraccionAlMar(false) > 2 * fraccionAlMar(true)); assert.ok(fraccionAlMar(false) <= 1); });
test('las etapas están en orden, cubren el ciclo y el avance va de 0 a 1', () => {
  for (const [id, a] of Object.entries(ANIMALES)) {
    assert.equal(a.etapas[0][0], 0); for (let i = 1; i < a.etapas.length; i++) assert.ok(a.etapas[i][0] > a.etapas[i - 1][0], id);
    assert.equal(etapaDe(id, 0).i, 0); assert.equal(etapaDe(id, 1).i, a.etapas.length - 1); assert.equal(etapaDe(id, 1).avance, 1);
    a.etapas.forEach((e, i) => assert.equal(etapaDe(id, e[0]).i, i));
  }
});
test('solo el mono es vivíparo; mariposa y rana hacen metamorfosis', () => {
  const v = Object.keys(ANIMALES).filter(k => ANIMALES[k].modo === 'vivíparo'), m = Object.keys(ANIMALES).filter(k => ANIMALES[k].metamorfosis);
  assert.deepEqual(v, ['mono']); assert.deepEqual(m, ['mariposa', 'rana']);
});
