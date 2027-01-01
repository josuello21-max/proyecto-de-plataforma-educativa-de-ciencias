import test from 'node:test'; import assert from 'node:assert/strict';
import * as M from '../js/modelos/motor.js';
const cerca = (a, b, t = 1e-9) => assert.ok(Math.abs(a - b) <= t, `${a} ≉ ${b}`);
const todos = function* () { for (const Tc of [400, 600, 900]) for (const Tf of [280, 300, 350]) for (const rpm of [0, 900, 3000]) for (const modo of ['pistón', 'refrigerador']) yield { Tc, Tf, rpm, modo }; };

test('Carnot = 1 − Tf/Tc', () => { cerca(M.calcular({ Tc: 600, Tf: 300 }).carnot, 50); cerca(M.calcular({ Tc: 900, Tf: 300 }).carnot, 100 * 2 / 3); });
test('la energía se conserva y el motor real nunca alcanza a Carnot', () => { for (const p of todos()) { const c = M.calcular(p); cerca(c.Qc, c.W + c.Qf, 1e-9); assert.ok(c.real > 0 && c.real < c.carnot, `${c.real} ${c.carnot}`); assert.ok(c.W > 0 && c.Qf > 0); assert.ok(c.cop < c.copCarnot); } });
test('sin roce el rendimiento sería el de Otto, 1 − r^(1−γ)', () => { const c = M.calcular({ Tc: 900, Tf: 300, rpm: 0 }); cerca(c.real / .9, c.otto, 1e-9); });
test('más revoluciones, más roce; más calor, más trabajo', () => {
  const a = { Tc: 700, Tf: 300 }; assert.ok(M.calcular({ ...a, rpm: 3000 }).real < M.calcular({ ...a, rpm: 600 }).real);
  assert.ok(M.calcular({ Tc: 900, Tf: 300, rpm: 900 }).W > M.calcular({ Tc: 500, Tf: 300, rpm: 900 }).W);
});
test('el refrigerador rinde más cuanto menor es el salto de temperatura', () => assert.ok(M.calcular({ Tc: 400, Tf: 350, modo: 'refrigerador' }).cop > 3 && M.calcular({ Tc: 900, Tf: 280, modo: 'refrigerador' }).cop < .3));
test('los cuatro tiempos en orden', () => { assert.deepEqual([90, 270, 450, 630, 810].map(a => M.fase(a)), ['admisión', 'compresión', 'expansión', 'escape', 'admisión']); assert.deepEqual([90, 240, 330, 30].map(a => M.fase(a, 'refrigerador')), ['admisión', 'compresión', 'escape', 'expansión']); });
test('pistón: 0 arriba, 1 abajo', () => { cerca(M.recorrido(0), 0); cerca(M.recorrido(180), 1); cerca(M.recorrido(360), 0); });
test('las válvulas están cerradas al comprimir y expandir, y nunca abiertas a la vez en mitad del tiempo', () => { for (let a = 190; a < 530; a += 5) { const v = M.valvulas(a); assert.equal(v.admision + v.escape, 0, `${a}`); } assert.ok(M.valvulas(90).admision > .9 && M.valvulas(630).escape > .9); });
test('el gas llega a Tc al encenderse y vuelve cerca de Tf', () => {
  const p = { Tc: 900, Tf: 300, rpm: 900, modo: 'pistón' }, c = M.calcular(p); cerca(M.gas(360.001, p).T, 900, .01); cerca(M.gas(359.999, p).T, c.T2, .01); cerca(M.gas(539.999, p).T, c.T2, .01); cerca(M.gas(90, p).T, 300);
  for (let a = 0; a < 720; a += 3) { const g = M.gas(a, p); assert.ok(g.T >= 299.9 && g.T <= 900.001 && g.P > 0 && g.V > 0 && g.V <= M.V1 + 1e-12); }
});
