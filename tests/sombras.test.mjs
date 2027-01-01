import test from 'node:test'; import assert from 'node:assert/strict';
import { eclipse, elongacion, latitud, nombreFase, cubierta, marea, amplitud, viva, SINODICO, INCLINACION } from '../js/modelos/sombras.js';

const DIAS = Array.from({ length: 591 }, (_, i) => i * .05);
test('eclipse solar solo en luna nueva y lunar solo en llena', () => {
  const vistos = new Set();
  for (const d of DIAS) for (let n = 0; n <= 1.0001; n += .02) { const e = eclipse(d, n); if (e.tipo) vistos.add(e.tipo); if (e.tipo === 'solar') assert.equal(nombreFase(d), 'Luna nueva'); if (e.tipo === 'lunar') assert.equal(nombreFase(d), 'Luna llena'); assert.ok(e.cobertura >= 0 && e.cobertura <= 1); }
  assert.deepEqual([...vistos].sort(), ['lunar', 'solar']);
});
test('solo cerca del nodo: con la órbita inclinada no hay eclipse', () => {
  for (const d of DIAS) for (const n of [0, .3, .6]) assert.equal(eclipse(d, n).tipo, '');
  assert.equal(eclipse(0, 1).tipo, 'solar'); assert.equal(eclipse(0, 1).cobertura, 1);
  assert.equal(eclipse(SINODICO / 2, 1).tipo, 'lunar'); assert.equal(eclipse(SINODICO / 2, 1).cobertura, 1);
  assert.ok(Math.abs(latitud(0, 0) - INCLINACION) < 1e-9);
});
test('hay eclipses parciales', () => { const a = eclipse(0, .77).cobertura, b = eclipse(SINODICO / 2, .87).cobertura; assert.ok(a > 0 && a < 1, String(a)); assert.ok(b > 0 && b < 1, String(b)); });
test('fases', () => { assert.equal(nombreFase(0), 'Luna nueva'); assert.equal(nombreFase(7.4), 'Cuarto creciente'); assert.equal(nombreFase(14.75), 'Luna llena'); assert.equal(nombreFase(22.15), 'Cuarto menguante'); assert.equal(nombreFase(3), 'Luna creciente'); assert.ok(elongacion(SINODICO) < 1e-6); });
test('área cubierta de un disco', () => { assert.equal(cubierta(1, 1, 2), 0); assert.equal(cubierta(1, 1, 0), 1); assert.ok(Math.abs(cubierta(1, 1, 1) - .391) < .001); });
test('sicigia > cuadratura', () => {
  for (const l of ['Balboa', 'Colón']) { assert.ok(amplitud(0, l) > amplitud(7.38, l) * 1.8); assert.ok(Math.abs(amplitud(0, l) - amplitud(SINODICO / 2, l)) < 1e-6); }
  assert.ok(viva(0) && viva(14.8)); assert.ok(!viva(7.4) && !viva(22.1));
});
test('Balboa entre 3 y 6 m; Colón cerca de 0.3 m', () => {
  for (const d of DIAS) { const b = amplitud(d, 'Balboa'), c = amplitud(d, 'Colón'); assert.ok(b >= 2.99 && b <= 6.01); assert.ok(c >= .19 && c <= .41); }
});
test('la marea a lo largo del día reproduce la amplitud y sube dos veces', () => {
  for (const d of [0, 7.4, 14.8]) { const h = Array.from({ length: 2400 }, (_, i) => marea(d, i / 100, 'Balboa')); const r = Math.max(...h) - Math.min(...h); assert.ok(Math.abs(r - amplitud(d, 'Balboa')) < .35, r + ' ' + d); let picos = 0; for (let i = 1; i < h.length - 1; i++) if (h[i] > h[i - 1] && h[i] >= h[i + 1]) picos++; assert.ok(picos >= 1 && picos <= 2); }
});
