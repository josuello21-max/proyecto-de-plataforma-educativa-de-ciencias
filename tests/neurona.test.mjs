import test from 'node:test'; import assert from 'node:assert/strict';
import * as N from '../js/modelos/neurona.js';
const cerca = (a, b, t, m) => assert.ok(Math.abs(a - b) <= t, `${m ?? ''} ${a} ≉ ${b} (±${t})`);

test('el reposo es estable en −65 mV', () => { const r = N.simular(() => 0, 200); cerca(r.estado.V, -65, .1); assert.ok(r.pico < -64.8 && !r.disparos.length); });
test('todo o nada: sobre el umbral el pico pasa de 0 mV; por debajo no', () => {
  const u = N.umbral(); assert.ok(u > 4 && u < 10, `umbral ${u}`);
  assert.ok(N.pulso(u - .5).pico < -35); assert.ok(N.pulso(u + .5).pico > 0);
  const a = N.pulso(10).pico, b = N.pulso(20).pico; assert.ok(a > 20 && b > 20); cerca(a, b, 8, 'el pico casi no depende del estímulo');
});
test('a mayor corriente sostenida, mayor frecuencia', () => {
  assert.equal(N.frecuencia(0), 0); assert.equal(N.frecuencia(3), 0);
  const f = [7, 10, 15, 20].map(N.frecuencia); assert.ok(f[0] > 40 && f[3] < 130, `${f}`); for (let i = 1; i < f.length; i++) assert.ok(f[i] > f[i - 1]);
});
test('periodo refractario: un segundo pulso muy seguido no dispara, más tarde sí', () => {
  const dos = sep => N.simular(t => t < 1 || (t >= sep && t < sep + 1) ? 10 : 0, sep + 20).disparos.length;
  assert.equal(dos(5), 1); assert.equal(dos(20), 2);
});
test('velocidad de conducción típica', () => { assert.equal(N.velocidad(true), 60); assert.equal(N.velocidad(false), 1); cerca(N.tiempo(true), 16.67, .01); assert.equal(N.tiempo(false), 1000); });
