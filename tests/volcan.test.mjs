import test from 'node:test'; import assert from 'node:assert/strict';
import { viscosidad, magma, erupcion, erupcionar, inicial, PRESION_MINIMA } from '../js/modelos/volcan.js';

test('más sílice, más viscosidad y otro tipo de magma', () => {
  assert.equal(viscosidad(50), 1); let antes = 0;
  for (let s = 45; s <= 75; s++) { const v = viscosidad(s); assert.ok(v > antes); antes = v; }
  assert.ok(viscosidad(70) > 1000); assert.equal(magma(48), 'basalto'); assert.equal(magma(58), 'andesita'); assert.equal(magma(70), 'riolita');
});
test('el basalto es efusivo aunque tenga mucho gas; la riolita con gas explota', () => {
  assert.equal(erupcion({ gas: 1, silice: 48, presion: 1 }).tipo, 'efusiva');
  assert.equal(erupcion({ gas: .8, silice: 70, presion: .8 }).tipo, 'explosiva');
  assert.equal(erupcion({ gas: 0, silice: 75, presion: 1 }).tipo, 'efusiva');
  assert.equal(erupcion({ gas: .8, silice: 58, presion: .8 }).tipo, 'explosiva');
});
test('VEI y columna crecen con gas, sílice y presión y quedan en rango', () => {
  for (const k of ['gas', 'silice', 'presion']) {
    let antes = -1; for (let i = 0; i <= 20; i++) { const e = { gas: .7, silice: 66, presion: .7 }; e[k] = k === 'silice' ? 45 + i * 1.5 : i / 20; const r = erupcion(e); assert.ok(r.altura >= antes - 1e-9 || r.tipo === 'explosiva' && antes < 1.1, `${k} ${i}`); antes = r.altura; assert.ok(r.vei >= 0 && r.vei <= 6 && Number.isInteger(r.vei)); assert.ok(r.altura > 0 && r.altura <= 30); }
  }
  assert.equal(erupcion({ gas: 1, silice: 75, presion: 1 }).vei, 6); assert.equal(erupcion({ gas: 0, silice: 50, presion: .5 }).vei, 0); assert.equal(erupcion({ gas: .5, silice: 50, presion: .5 }).vei, 1);
});
test('solo cuenta como erupción si hay presión', () => {
  const e = inicial(); assert.equal(e.erupciono, false); e.presion = PRESION_MINIMA - .01;
  assert.equal(erupcionar(e).ok, false); assert.equal(e.erupciones, 0); assert.equal(e.erupciono, false);
  e.presion = .5; assert.equal(erupcionar(e).ok, true); assert.equal(e.erupciones, 1); assert.equal(e.erupciono, true);
});
