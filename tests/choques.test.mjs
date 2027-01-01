import test from 'node:test'; import assert from 'node:assert/strict';
import * as C from '../js/modelos/choques.js';
const cerca = (a, b, t = 1e-9) => assert.ok(Math.abs(a - b) <= t, `${a} ≉ ${b}`);

test('la cantidad de movimiento se conserva para cualquier restitución', () => {
  for (const m1 of [.1, .7, 2]) for (const m2 of [.1, 1.3, 2]) for (const e of [0, .35, 1]) for (const [v1, v2] of [[1, 0], [3, -3], [-1, -2.5]]) {
    const c = C.choque({ m1, m2, v1, v2, e }); cerca(c.pf, c.p); cerca(c.v2f - c.v1f, e * (v1 - v2));
  }
});
test('elástico con masas iguales: intercambian velocidades y no se pierde energía', () => { const c = C.choque({ m1: .5, m2: .5, v1: 1, v2: -.4, e: 1 }); cerca(c.v1f, -.4); cerca(c.v2f, 1); cerca(c.perdida, 0, 1e-9); });
test('perfectamente inelástico: quedan juntos y se pierde energía', () => { const c = C.choque({ m1: 1, m2: 1, v1: 2, v2: 0, e: 0 }); cerca(c.v1f, 1); cerca(c.v2f, 1); cerca(c.perdida, 50); });
test('frontales iguales e inelásticos pierden el 100 %', () => cerca(C.choque({ m1: 1, m2: 1, v1: 2, v2: -2, e: 0 }).perdida, 100));
test('si no se acercan, no hay choque', () => { const c = C.choque({ m1: 1, m2: 1, v1: 0, v2: 1, e: 1 }); assert.equal(c.chocan, false); cerca(c.v1f, 0); cerca(c.fuerza, 0); });
test('el área del pulso de fuerza es el impulso', () => {
  const p = { m1: .5, m2: 1.5, v1: 2, v2: -1, e: .6 }, c = C.choque(p); let J = 0; const h = c.dt / 4000;
  for (let i = 0; i < 4000; i++) J += C.durante(p, c, (i + .5) * h).F * h;
  cerca(J, c.J, 1e-5); cerca(C.durante(p, c, c.dt).v1, c.v1f); cerca(C.durante(p, c, c.dt).v2, c.v2f);
});
test('el casco alarga el golpe y reduce 10 veces la fuerza sobre el huevo', () => {
  const a = C.golpeHuevo(1, false), b = C.golpeHuevo(1, true); cerca(a.F / b.F, 10, 1e-9); assert.equal(a.roto, true); assert.equal(b.roto, false);
  assert.equal(C.golpeHuevo(.3, false).roto, false); assert.equal(C.golpeHuevo(6, true).roto, true);
});
test('la salida deja los carros dentro del carril y sin encimarse, y el encuentro ocurre dentro', () => {
  const vs = [-3, -2.9, -1, -.1, 0, .1, 1, 2.9, 3];
  for (const v1 of vs) for (const v2 of vs) {
    const s = C.salida({ v1, v2 }); assert.ok(s.x1 >= -C.FIN && s.x2 <= C.FIN, `${v1} ${v2} ${s.x1} ${s.x2}`);
    if (v1 > v2) { assert.ok(s.x2 - s.x1 >= 2 * (C.MEDIO + C.PARACHOQUES) - 1e-9); cerca(s.x2 + v2 * s.t - (s.x1 + v1 * s.t), 2 * (C.MEDIO + C.PARACHOQUES)); assert.ok(Math.abs(s.xc) <= C.FIN - .2, `${v1} ${v2} ${s.xc}`); }
  }
});
