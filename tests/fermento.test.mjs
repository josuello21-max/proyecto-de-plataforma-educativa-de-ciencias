import test from 'node:test'; import assert from 'node:assert/strict';
import { M, medidas, actividad, velocidad, azucarRestante, viva, volumenMasa } from '../js/modelos/fermento.js';
const cerca = (a, b, t, m = '') => assert.ok(Math.abs(a - b) <= t, `${m} ${a} ≉ ${b} (±${t})`);

test('estequiometría exacta: la masa de los reactivos es la de los productos', () => {
  for (const tiempo of [30, 90, 180]) {
    const f = medidas({ T: 30, azucar: 15, tiempo });
    cerca(f.etanol + f.gCO2, f.usado, f.usado * 2e-3, 'fermentación');
    cerca(f.etanol / f.usado, 2 * M.etanol / M.glucosa, 1e-9);
    const r = medidas({ T: 30, azucar: 15, tiempo, oxigeno: true });
    cerca(r.gCO2 + r.agua, r.usado + r.o2, (r.usado + r.o2) * 2e-3, 'respiración'); assert.equal(r.etanol, 0);
    cerca(r.gCO2 / r.usado, 6 * M.co2 / M.glucosa, 1e-9);
  }
});
test('ATP y modo', () => {
  assert.equal(medidas({}).atp, 2); assert.equal(medidas({}).modo, 'fermentación');
  assert.equal(medidas({ oxigeno: true }).atp, 30); assert.equal(medidas({ oxigeno: true }).modo, 'respiración');
});
test('temperatura: óptimo cerca de 35 °C, lenta en la refri, muerta desde 50 °C', () => {
  let mejor = 0; for (let T = 0; T <= 60; T++) if (actividad(T) > actividad(mejor)) mejor = T; assert.equal(mejor, 35);
  assert.ok(actividad(4) < .03); assert.ok(actividad(25) > .5 && actividad(25) < .8); assert.ok(actividad(45) < .3);
  for (const T of [50, 55, 60]) { assert.equal(viva(T), false); const m = medidas({ T, azucar: 20, tiempo: 180 }); assert.equal(m.co2, 0); assert.equal(m.volumen, 1); assert.equal(m.etanol, 0); }
  assert.ok(viva(49));
});
test('Michaelis–Menten: más azúcar, más rápido, pero con tope', () => {
  assert.equal(velocidad(35, 0), 0); const a = velocidad(35, 1), b = velocidad(35, 2), c = velocidad(35, 20), d = velocidad(35, 40);
  assert.ok(b > a && c > b); assert.ok(b < 2 * a); assert.ok(d / c < 1.05);
});
test('el azúcar solo baja y nunca es negativo', () => {
  let ant = 5; for (let t = 0; t <= 180; t += 10) { const s = azucarRestante(35, 5, t); assert.ok(s <= ant + 1e-12 && s >= 0); ant = s; }
  assert.ok(azucarRestante(35, 5, 180) < .05);
});
test('la masa: casi dobla en 1 h a 35 °C, no sube sin azúcar ni en frío', () => {
  const v = medidas({ T: 35, azucar: 10, tiempo: 60 }).volumen; assert.ok(v > 1.9 && v < 2.3, String(v));
  assert.equal(medidas({ T: 35, azucar: 0, tiempo: 180 }).volumen, 1);
  assert.ok(medidas({ T: 4, azucar: 10, tiempo: 180 }).volumen < 1.12);
  assert.ok(medidas({ T: 25, azucar: 10, tiempo: 60 }).volumen < v);
  assert.ok(volumenMasa(1e9) <= 3); assert.equal(volumenMasa(0), 1);
});
