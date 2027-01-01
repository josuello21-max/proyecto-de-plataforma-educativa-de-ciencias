import test from 'node:test'; import assert from 'node:assert/strict';
import { fotosintesis, factorLuz, factorCO2, factorT, factorAgua, apertura, acumular, minimoSuave, RESPIRACION, MG_GLUCOSA_ML_O2, T_OPTIMA } from '../js/modelos/fotosintesis.js';
const B = { luz: .6, color: 'blanca', co2: 400, agua: .8, T: 25 }, f = o => fotosintesis({ ...B, ...o });

test('sin luz, CO₂ o agua no hay fotosíntesis', () => { for (const o of [{ luz: 0 }, { co2: 0 }, { agua: 0 }]) assert.equal(f(o).tasa, 0); assert.equal(f({ luz: 0 }).neto, false); });
test('la luz satura y el CO₂ sigue a Michaelis', () => {
  assert.ok(factorLuz(.2) - factorLuz(.1) > factorLuz(1) - factorLuz(.9)); assert.ok(Math.abs(factorLuz(1) - 1) < 1e-9);
  assert.ok(Math.abs(factorCO2(1200) - 1) < 1e-9); assert.ok(Math.abs(factorCO2(300) - .625) < 1e-9);
});
test('la temperatura tiene su óptimo cerca de 28 °C', () => { assert.equal(factorT(T_OPTIMA), 1); assert.ok(factorT(28) > factorT(18) && factorT(28) > factorT(38)); assert.ok(f({ T: 48 }).tasa < .05); });
test('la luz verde se aprovecha menos', () => { const t = c => f({ color: c, co2: 1200 }).tasa; assert.ok(t('blanca') >= t('roja') && t('roja') >= t('azul') && t('azul') > t('verde') * 1.3); });
test('mínimo suavizado y factor limitante', () => {
  assert.ok(Math.abs(minimoSuave([1, .3, 1, 1]) - .3) < 1e-9); assert.ok(minimoSuave([.5, .5, 1, 1]) < .5);
  assert.equal(f({ luz: .05 }).limitante, 'luz'); assert.equal(f({ luz: 1, co2: 100 }).limitante, 'CO₂'); assert.equal(f({ agua: .1 }).limitante, 'agua'); assert.equal(f({ T: 44 }).limitante, 'temperatura');
  assert.equal(f({ luz: 1, co2: 1200, agua: 1, T: 28 }).limitante, ''); assert.ok(Math.abs(f({ luz: 1, co2: 1200, agua: 1, T: 28 }).tasa - 1) < .01);
});
test('respiración: con poca luz no hay ganancia neta ni burbujas', () => { const d = f({ luz: .02 }); assert.ok(d.tasa < RESPIRACION); assert.equal(d.neto, false); assert.equal(acumular({}, d.tasa, 100).o2, 0); });
test('O₂ y glucosa en proporción 6:1 y siempre crecientes', () => {
  const a = acumular({}, .7, 10), b = acumular(a, .7, 10); assert.ok(b.o2 > a.o2 && a.o2 > 0); assert.ok(Math.abs(b.glucosa / b.o2 - MG_GLUCOSA_ML_O2) < 1e-9);
  assert.ok(Math.abs((b.glucosa / 180.16) * 6 - b.o2 / 24.47) < 1e-9);
});
test('los estomas se cierran en la oscuridad y sin agua', () => { assert.equal(apertura({ luz: 0, agua: 1, T: 25 }), 0); assert.equal(apertura({ luz: 1, agua: .05, T: 25 }), 0); assert.ok(apertura({ luz: .8, agua: .8, T: 25 }) > .85); assert.ok(apertura({ luz: .8, agua: .8, T: 45 }) < .35); });
