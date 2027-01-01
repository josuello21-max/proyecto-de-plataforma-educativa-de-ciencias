import test from 'node:test'; import assert from 'node:assert/strict';
import * as O from '../js/modelos/orbita.js';
const cerca = (a, b, t) => assert.ok(Math.abs(a - b) <= t, `${a} ≉ ${b}`);
const T = { cuerpo: 'Tierra' };

test('velocidad circular y de escape', () => {
  cerca(O.vCirc('Tierra', 400), 7.67, .01); cerca(O.vEsc('Tierra', 400), 10.85, .01);
  cerca(O.vCirc('Luna', 200), 1.59, .01); cerca(O.vCirc('Marte', 200), 3.45, .01);
  cerca(O.vEsc('Tierra', 1000) / O.vCirc('Tierra', 1000), Math.SQRT2, 1e-12);
});
test('órbita geoestacionaria: 35 786 km dan un día sideral', () => {
  const v = O.vCirc('Tierra', O.H_GEO), e = O.elementos({ ...T, v, h: O.H_GEO });
  cerca(e.T, 1436.07, .5); cerca(v, 3.075, .002); assert.equal(e.tipo, 'circular'); assert.equal(e.geo, true);
  for (const v2 of [3.07, 3.08]) assert.equal(O.elementos({ ...T, v: v2, h: 35800 }).geo, true);
  assert.equal(O.elementos({ ...T, v: 3.07, h: 30000 }).geo, false);
});
test('los cuatro tipos de trayectoria', () => {
  const t = (v, h = 400) => O.elementos({ ...T, v, h }).tipo;
  assert.equal(t(0), 'cae'); assert.equal(t(5), 'cae'); assert.equal(t(7.67), 'circular'); assert.equal(t(9), 'elipse'); assert.equal(t(10.9), 'escapa'); assert.equal(t(12), 'escapa');
});
test('perigeo y apogeo según la velocidad', () => {
  const rapido = O.elementos({ ...T, v: 9, h: 400 }); cerca(rapido.peri, 400, 1e-6); assert.ok(rapido.apo > 5000);
  const lento = O.elementos({ ...T, v: 3, h: 20000 }); cerca(lento.apo, 20000, 1e-6); assert.ok(lento.peri < 20000);
});
test('el integrador conserva la energía y cierra la elipse', () => {
  const p = { ...T, v: 9, h: 400 }, e = O.elementos(p), s = O.salida(p), mu = O.CUERPOS.Tierra.mu, E0 = O.energia(s, mu);
  let min = Infinity, max = 0;
  O.avanzar(s, mu, e.T * 60, 0, q => { const r = Math.hypot(q.x, q.y); min = Math.min(min, r); max = Math.max(max, r); });
  cerca(O.energia(s, mu), E0, Math.abs(E0) * 1e-4); cerca(s.x, 0, 60); cerca(s.y, e.r, 10); cerca(max, e.ra, 10); cerca(min, e.rp, 10);
});
test('veinte vueltas circulares sin cambiar de radio', () => {
  const p = { ...T, v: O.vCirc('Tierra', 2000), h: 2000 }, e = O.elementos(p), s = O.salida(p);
  O.avanzar(s, O.CUERPOS.Tierra.mu, 20 * e.T * 60); cerca(Math.hypot(s.x, s.y), e.r, 1);
});
test('caída y escape ocurren de verdad', () => {
  const c = { ...T, v: 6, h: 1000 }, ec = O.elementos(c), s = O.salida(c);
  assert.equal(O.avanzar(s, O.CUERPOS.Tierra.mu, 20000, ec.rFin), true); cerca(Math.hypot(s.x, s.y), 6371, 1);
  const x = { ...T, v: 11, h: 400 }, q = O.salida(x);
  assert.equal(O.avanzar(q, O.CUERPOS.Tierra.mu, 86400, O.elementos(x).rFin), false); assert.ok(Math.hypot(q.x, q.y) > 200000); assert.ok(O.energia(q, O.CUERPOS.Tierra.mu) > 0);
});
