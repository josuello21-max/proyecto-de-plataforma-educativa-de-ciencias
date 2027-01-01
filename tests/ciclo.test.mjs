import test from 'node:test'; import assert from 'node:assert/strict';
import * as C from '../js/modelos/ciclo.js';

const maxDia = f => { let m = 1; for (let d = 1; d <= 28; d += .25) if (f(d) > f(m)) m = d; return m; };
test('el pico de LH ocurre un día antes de la ovulación', () => {
  assert.equal(maxDia(C.lh), C.OVULACION - 1); assert.ok(C.lh(13) > .95 && C.lh(5) < .15 && C.lh(22) < .15);
});
test('estrógeno antes de ovular, progesterona después', () => {
  assert.ok(maxDia(C.estrogeno) > 11 && maxDia(C.estrogeno) < 13.5);
  assert.ok(maxDia(C.progesterona) >= 20 && maxDia(C.progesterona) <= 22);
  assert.ok(C.progesterona(7) < .1); assert.ok(C.progesterona(28) < .2);
});
test('endometrio entre 2 y 12 mm: se renueva y crece', () => {
  for (let d = 1; d <= 28; d += .1) { const m = C.endometrio(d); assert.ok(m >= 2 - 1e-9 && m <= 12 + 1e-9); }
  assert.equal(C.endometrio(5), 2); assert.equal(C.endometrio(22), 12); assert.ok(Math.abs(C.endometrio(28.999) - C.endometrio(1)) < .1);
});
test('fases en orden, óvulo, folículo y cuerpo lúteo', () => {
  const vistas = []; for (let d = 1; d <= 28; d++) { const f = C.fase(d); if (vistas.at(-1) !== f) vistas.push(f); assert.equal(C.ovuloVisible(d), d === 14 || d === 15); }
  assert.deepEqual(vistas, ['menstruación', 'folicular', 'ovulación', 'lútea']);
  assert.ok(C.foliculo(13) > .95 && C.foliculo(2) < .25); assert.equal(C.foliculo(16), 0); assert.equal(C.cuerpoLuteo(10), 0); assert.ok(C.cuerpoLuteo(21) > .9);
});
test('protección: condón muy alta; indetectable no transmite', () => {
  assert.equal(C.riesgo('nada'), 1); assert.ok(C.riesgo('condon') <= .2 && C.riesgo('condon') > 0); assert.equal(C.riesgo('tratamiento'), 0);
  assert.equal(C.entran('nada'), 10); assert.equal(C.entran('tratamiento'), 0); assert.ok(C.VARIACION.adulto[0] === 21 && C.VARIACION.adulto[1] === 35);
});
