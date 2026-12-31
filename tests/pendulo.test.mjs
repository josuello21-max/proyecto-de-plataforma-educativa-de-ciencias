import test from 'node:test'; import assert from 'node:assert/strict';
import * as P from '../js/modelos/pendulo.js';
const cerca = (a, b, t, m) => assert.ok(Math.abs(a - b) <= t, `${m ?? ''} ${a} ≉ ${b} (±${t})`);
const rad = g => g * Math.PI / 180, base = { sistema: 'pendulo', L: 1, m: .5, k: 20, g: 9.81, roce: 0 };

test('sin roce la energía se conserva (péndulo y resorte)', () => {
  for (const [p, x0] of [[base, rad(80)], [{ ...base, sistema: 'resorte', k: 100, m: .1 }, .2]]) {
    const e = { x: x0, v: 0 }, E0 = P.energia(e, p).E;
    for (let i = 0; i < 30000; i++) P.paso(e, P.DT, p);
    cerca(P.energia(e, p).E / E0, 1, 1e-4);
  }
});
test('con roce la energía solo disminuye', () => { const p = { ...base, roce: .5 }, e = { x: rad(40), v: 0 }; let antes = P.energia(e, p).E; for (let i = 0; i < 4000; i++) { P.paso(e, P.DT, p); const E = P.energia(e, p).E; assert.ok(E <= antes + 1e-12); antes = E; } assert.ok(antes < .7 * P.energia({ x: rad(40), v: 0 }, p).E); });
test('a 5° el periodo es 2π√(L/g) con menos de 0.1 % de error, en cada planeta', () => { for (const g of Object.values(P.G)) for (const L of [.2, 1, 2]) { const p = { ...base, L, g }; cerca(P.medir(p, rad(5)) / P.periodoPendulo(L, g), 1, .001); } });
test('a 60° el periodo es cerca de 7.3 % mayor', () => cerca(P.medir(base, rad(60)) / P.periodoPendulo(1, 9.81), 1.0732, .001));
test('la masa no cambia el periodo del péndulo', () => cerca(P.medir({ ...base, m: .1 }, rad(30)), P.medir({ ...base, m: 2 }, rad(30)), 1e-9));
test('resorte: T = 2π√(m/k), sin depender de la amplitud ni de la gravedad', () => { for (const [m, k] of [[.1, 100], [.5, 20], [2, 5]]) { const p = { ...base, sistema: 'resorte', m, k }; for (const x of [.01, .2]) cerca(P.medir(p, x), 2 * Math.PI * Math.sqrt(m / k), 1e-4); cerca(P.medir({ ...p, g: 1.62 }, .1), P.medir(p, .1), 1e-9); } });
test('el cronómetro completa exactamente 10 oscilaciones', () => { const m = P.medidor(10); let t = 0; for (let i = 0; i < 100000 && m.T === null; i++, t += .001) m.ver(t, Math.sin(2 * Math.PI * t / 1.5), t + .001, Math.sin(2 * Math.PI * (t + .001) / 1.5)); cerca(m.T, 1.5, 1e-4); assert.equal(m.vueltas, 10); });
test('un roce muy fuerte puede impedir la oscilación', () => assert.equal(P.medir({ ...base, L: 2, g: 1.62, m: .1, roce: 1 }, rad(20)), null));
