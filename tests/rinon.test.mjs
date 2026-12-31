import test from 'node:test'; import assert from 'node:assert/strict';
import * as K from '../js/modelos/rinon.js';

test('balance de agua exacto en todo el rango', () => {
  for (let a = 0; a <= 4; a += .25) for (let s = 0; s <= 15; s += 1) for (let c = 0; c <= 1; c += .1) {
    const d = K.diario(a, s, c);
    assert.ok(Math.abs(a + K.PAR.comida - (K.PAR.insensible + d.sudor + d.orina + d.balance)) < 1e-9);
    assert.ok(d.orina >= .5 && d.orina <= 20); assert.ok(d.concentracion >= 50 - 1e-9 && d.concentracion <= 1200 + 1e-9);
    assert.ok(Math.abs(d.orina * d.concentracion - d.carga) < 1e-9); assert.ok(d.adh >= 0 && d.adh <= 1);
    assert.ok(Math.abs(d.reabsorbido + d.orina - 180) < 1e-9);
  }
});
test('día normal: ~1.6 L de orina amarilla; 180 L filtrados', () => {
  const d = K.diario(1.5, 8, 0); assert.equal(d.filtrado, 180); assert.ok(Math.abs(d.orina - 1.6) < 1e-9); assert.equal(d.color, 'amarilla'); assert.ok(d.reabsorbido / 180 > .99);
});
test('mucha agua: orina abundante, clara y poca ADH', () => { const d = K.diario(4, 3, 0); assert.ok(d.orina > 3.5); assert.equal(d.color, 'clara'); assert.ok(d.adh < .4); });
test('calor y poca agua: poca orina, oscura, mucha ADH y déficit', () => { const d = K.diario(.5, 8, .8); assert.ok(d.orina < 1); assert.equal(d.color, 'oscura'); assert.ok(d.adh > .9); assert.ok(d.balance < 0); });
test('más sal arrastra más agua y concentra la orina', () => {
  assert.ok(K.diario(0, 15, 0).orina > K.diario(0, 0, 0).orina); assert.ok(K.diario(2, 15, 0).concentracion > K.diario(2, 2, 0).concentracion);
});
test('la vejiga se llena según la orina y vaciar cuenta', () => {
  const s = K.crearRinon(); K.vaciar(s); assert.equal(s.vaciados, 1); K.pasoRinon(s, 15, 1.6, 480); assert.ok(Math.abs(s.vejiga - .8) < 1e-9);
  K.pasoRinon(s, 60, 1.6, 480); assert.equal(s.vejiga, 1); assert.ok(s.llena); assert.ok(Math.abs(K.vaciar(s) - .5) < 1e-9); assert.equal(s.vaciados, 2); assert.equal(s.vejiga, 0);
  K.vaciar(s); assert.equal(s.vaciados, 2);
});
