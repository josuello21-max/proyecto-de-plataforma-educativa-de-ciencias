import test from 'node:test'; import assert from 'node:assert/strict';
import { lavado, cultivo, siembra, radio, colonias, TIPOS, MAX_COLONIAS } from '../js/modelos/microbios.js';

test('lavado: sin frotar queda todo; 20 s con jabón dejan menos del 10 %', () => {
  assert.equal(lavado(0, true), 100); assert.equal(lavado(0, false), 100);
  assert.ok(lavado(20, true) < 10); assert.ok(lavado(20, false) > 30); assert.ok(lavado(5, true) > 40);
  for (let t = 1; t <= 40; t++) { assert.ok(lavado(t, true) < lavado(t - 1, true)); assert.ok(lavado(t, true) < lavado(t, false)); }
});
test('con antibiótico las resistentes pasan a dominar (selección)', () => {
  assert.ok(Math.abs(cultivo(0, true).resistentes - 4) < .01);
  let antes = 0; for (let h = 0; h <= 24; h += 3) { const r = cultivo(h, true).resistentes; assert.ok(r >= antes); antes = r; }
  assert.ok(antes > 95);
  assert.ok(cultivo(24, false).resistentes < 5, 'sin antibiótico no ganan terreno');
});
test('el antibiótico no hace nada contra virus ni hongos', () => {
  for (const t of ['virus', 'hongo']) assert.deepEqual(cultivo(18, true, t), cultivo(18, false, t));
  const l = siembra(100); assert.equal(colonias(l, 24, false, 'virus'), 0);
  assert.equal(colonias(l, 24, true, 'hongo'), colonias(l, 24, false, 'hongo'));
});
test('placa: nada al inicio, colonias al día siguiente, menos si te lavaste', () => {
  const sucia = siembra(100), limpia = siembra(lavado(30, true));
  assert.equal(sucia.length, MAX_COLONIAS); assert.equal(colonias(sucia, 0, false, 'bacteria'), 0);
  assert.equal(colonias(sucia, 24, false, 'bacteria'), MAX_COLONIAS);
  assert.ok(colonias(limpia, 24, false, 'bacteria') < 10);
  const anti = colonias(sucia, 24, true, 'bacteria'); assert.ok(anti > 0 && anti < 12);
  for (const c of sucia) assert.ok(Math.hypot(c.x, c.y) <= 1 && radio(c, 24, false, 'bacteria') <= 1);
});
test('tamaños: virus mucho menor que bacteria, bacteria menor que hongo', () => {
  assert.ok(TIPOS.virus.tam < TIPOS.bacteria.tam / 10); assert.ok(TIPOS.bacteria.tam < TIPOS.hongo.tam);
});
