import test from 'node:test'; import assert from 'node:assert/strict';
import * as R from '../js/modelos/rampa.js';
const cerca = (a, b, t = 1e-9) => assert.ok(Math.abs(a - b) <= t, `${a} ≉ ${b}`);
const f = (angulo, material = 'madera', masa = 5) => R.fuerzas({ angulo, material, masa });

test('en plano horizontal: normal = peso y no hay fricción', () => { const q = f(0); cerca(q.normal, q.peso); cerca(q.friccion, 0); assert.equal(q.desliza, false); });
test('ángulo crítico de cada material: desliza solo si tan θ > μE', () => {
  cerca(f(0, 'hielo').limite, 5.71, .01); cerca(f(0, 'madera').limite, 26.57, .01); cerca(f(0, 'goma').limite, 41.99, .01);
  for (const m of Object.keys(R.MATERIALES)) { const l = f(0, m).limite; assert.equal(f(l - .1, m).desliza, false); assert.equal(f(l + .1, m).desliza, true); }
});
test('quieto: la fricción estática iguala la componente paralela', () => { const q = f(20); cerca(q.friccion, q.paralela); cerca(q.neta, 0); cerca(q.a, 0); assert.ok(q.friccion <= q.muE * q.normal); });
test('deslizando: a = g(sen θ − μC cos θ)', () => { const th = 40 * Math.PI / 180, q = f(40); cerca(q.a, R.G * (Math.sin(th) - .3 * Math.cos(th))); cerca(q.neta, q.a * 5); });
test('la masa cambia las fuerzas pero no la aceleración ni el límite', () => { const a = f(35, 'madera', 1), b = f(35, 'madera', 20); cerca(a.a, b.a); cerca(a.limite, b.limite); cerca(b.peso / a.peso, 20); cerca(b.friccion / a.friccion, 20); });
test('recorrido: llega a la meta con v² = 2·a·d', () => {
  const a = f(30).a, fin = R.movimiento(a, 99); assert.equal(fin.llego, true); cerca(fin.s, R.RECORRIDO); cerca(fin.v ** 2, 2 * a * R.RECORRIDO); cerca(fin.t, Math.sqrt(2 * R.RECORRIDO / a));
  const medio = R.movimiento(a, fin.t / 2); cerca(medio.s, R.RECORRIDO / 4); assert.equal(medio.llego, false); assert.equal(R.movimiento(0, 10).s, 0);
});
