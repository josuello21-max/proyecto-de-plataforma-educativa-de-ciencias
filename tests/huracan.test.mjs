import test from 'node:test'; import assert from 'node:assert/strict';
import { categoria, presionDe, motivoDe, ciclon, inicial } from '../js/modelos/huracan.js';
const base = { tmar: 29, lat: 15, cizalla: .1, dias: 6 };

test('categorías Saffir-Simpson en sus límites', () => {
  for (const [v, c] of [[118, 0], [119, 1], [153, 1], [154, 2], [177, 2], [178, 3], [208, 3], [209, 4], [251, 4], [252, 5]]) assert.equal(categoria(v), c, `${v}`);
});
test('los tres requisitos: mar cálido, giro y poca cizalla', () => {
  assert.equal(motivoDe({ ...base, tmar: 26.4 }), 'agua fría'); assert.equal(motivoDe({ ...base, tmar: 26.5 }), '');
  assert.equal(motivoDe({ ...base, lat: 4 }), 'sin giro'); assert.equal(motivoDe({ ...base, lat: 5 }), ''); assert.equal(motivoDe({ ...base, cizalla: .7 }), 'cizalla');
  for (const mal of [{ tmar: 24 }, { lat: 0 }, { cizalla: 1 }]) { const c = ciclon({ ...base, dias: 10, ...mal }); assert.equal(c.forma, false); assert.equal(c.categoria, 0); assert.equal(c.ojo, 0); assert.ok(c.viento < 63); assert.ok(c.motivo); }
});
test('necesita días para crecer, más calor da más viento y la cizalla lo debilita', () => {
  assert.equal(ciclon({ ...base, dias: 0 }).forma, false); assert.equal(ciclon({ ...base, dias: 0 }).motivo, '');
  let antes = 0; for (let d = 0; d <= 10; d++) { const v = ciclon({ ...base, dias: d }).viento; assert.ok(v >= antes); antes = v; }
  assert.ok(ciclon({ ...base, tmar: 31 }).viento > ciclon(base).viento); assert.ok(ciclon({ ...base, cizalla: .4 }).viento < ciclon(base).viento);
});
test('se alcanzan las categorías 1 a 5', () => {
  const vistos = new Set(); for (let t = 26.5; t <= 32; t += .1) for (const c of [0, .1, .2, .3]) vistos.add(ciclon({ tmar: t, lat: 15, cizalla: c, dias: 10 }).categoria);
  for (const c of [0, 1, 2, 3, 4, 5]) assert.ok(vistos.has(c), `categoría ${c}`);
  assert.equal(ciclon({ tmar: 32, lat: 15, cizalla: 0, dias: 10 }).categoria, 5);
});
test('a más viento, menos presión', () => {
  let antes = 2000; for (let v = 40; v <= 290; v += 10) { const p = presionDe(v); assert.ok(p < antes); antes = p; }
  assert.ok(presionDe(252) > 890 && presionDe(252) < 925); assert.ok(ciclon(inicial()).categoria >= 1);
});
