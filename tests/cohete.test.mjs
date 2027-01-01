import test from 'node:test'; import assert from 'node:assert/strict';
import * as C from '../js/modelos/cohete.js';
const base = { masa: 2, empuje: 50, combustible: .5, planeta: 'tierra', aire: true };
const cerca = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
const alFinMotor = p => { const e = C.inicial(p), tb = C.duracionMotor(p); while (e.fuel > 0) C.paso(e, C.DT, p); return { e, tb }; };

test('sin aire, al apagarse el motor v = Tsiolkovski − g·t', () => {
  for (const planeta of ['tierra', 'luna', 'marte']) for (const combustible of [.2, 1]) {
    const p = { ...base, planeta, combustible, empuje: 80, aire: false }, { e, tb } = alFinMotor(p);
    cerca(e.v, C.tsiolkovski(p) - C.G[planeta] * tb, .002);
  }
});
test('la aceleración inicial cumple F = m·a', () => { const e = C.paso(C.inicial(base), 1e-4, base); cerca(e.a, (50 - 2.5 * 9.81) / 2.5, .001); });
test('no despega si el empuje es menor que el peso en todo el quemado', () => {
  const p = { ...base, masa: 5, empuje: 20, combustible: .5 }; assert.equal(C.despega(p), false);
  const s = C.simular(p); assert.equal(s.volo, false); assert.equal(s.hmax, 0); assert.equal(s.tApogeo, null);
});
test('en la Luna el mismo cohete sube mucho más y el aire no cuenta', () => {
  const t = C.simular(base), l = C.simular({ ...base, planeta: 'luna' }); assert.ok(l.hmax > 3 * t.hmax);
  cerca(C.simular({ ...base, planeta: 'luna', aire: false }).hmax, l.hmax, 1e-9);
});
test('el aire reduce la altura máxima', () => assert.ok(C.simular(base).hmax < .85 * C.simular({ ...base, aire: false }).hmax));
test('con aire el paracaídas permite aterrizar suave; sin aire no frena', () => {
  assert.ok(C.simular(base).impacto < C.SUAVE); assert.ok(C.simular({ ...base, aire: false }).impacto > 50);
});
test('sin aire, la subida libre cumple h = v²/(2g)', () => {
  const p = { ...base, aire: false }, { e } = alFinMotor(p), h0 = e.h, v0 = e.v; cerca(C.simular(p).hmax, h0 + v0 * v0 / (2 * 9.81), .002);
});
test('más masa sin combustible, menos altura', () => assert.ok(C.simular({ ...base, masa: 3 }).hmax < C.simular(base).hmax));
