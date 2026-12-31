import test from 'node:test'; import assert from 'node:assert/strict';
import { estadoFlor, factorAgua, diaGerminacion, colorHija, logistico } from '../js/modelos/flor.js';
const E = (dia, o = {}) => estadoFlor({ dia, polinizada: true, agua: .6, luz: .8, ...o });

test('sin polinización no hay fruto ni semilla', () => { const s = estadoFlor({ dia: 90, polinizada: false }); assert.equal(s.etapa, 'flor'); assert.equal(s.altura, 0); assert.equal(s.germinada, false); });
test('el ciclo avanza en orden', () => {
  assert.equal(E(0).etapa, 'polinizada'); assert.equal(E(10).etapa, 'fruto'); assert.equal(E(42).etapa, 'semilla'); assert.equal(E(60).etapa, 'plantula'); assert.equal(E(110).etapa, 'adulta');
  let h = 0; for (let d = 0; d <= 120; d++) { const a = E(d).altura; assert.ok(a >= h); h = a; } assert.ok(h > 100 && h <= 120);
});
test('el agua tiene un óptimo cerca de 0.6', () => { assert.ok(factorAgua(.6) > factorAgua(.3) && factorAgua(.6) > factorAgua(.95)); assert.ok(E(100).altura > E(100, { agua: .25 }).altura); assert.ok(E(100).altura > E(100, { agua: 1 }).altura); });
test('no germina con agua menor de 0.15', () => { assert.equal(diaGerminacion(.14), Infinity); const s = E(120, { agua: .1 }); assert.equal(s.germinada, false); assert.equal(s.etapa, 'semilla'); });
test('germina sin luz pero no crece sin ella', () => { const s = E(120, { luz: 0 }); assert.equal(s.germinada, true); assert.equal(s.etapa, 'plantula'); assert.equal(s.altura, 2); assert.ok(logistico(20, .1) > 2); });
test('las hijas por semilla varían poco de color', () => { assert.notEqual(colorHija(.1), colorHija(.9)); const d = Math.abs(colorHija(.9) - colorHija(.5)); assert.ok(Math.min(d, 1 - d) < .08); });
