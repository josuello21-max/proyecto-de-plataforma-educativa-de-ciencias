import test from 'node:test'; import assert from 'node:assert/strict';
import * as E from '../js/modelos/equilibrio.js';
const cerca = (a, b, t, m) => assert.ok(Math.abs(a - b) <= t, `${m ?? ''} ${a} ≉ ${b} (±${t})`);
const masa = s => s.N2O4 + s.NO2 / 2;
const correr = (s, t) => { for (let i = 0; i < t * 30; i++) E.avanzar(s, 1 / 30); return s; };

test('Kc(298) = 4.6×10⁻³ y crece con T según van ’t Hoff', () => {
  cerca(E.Kc(298), 4.6e-3, 1e-12);
  cerca(Math.log(E.Kc(350) / E.Kc(298)), 57200 / 8.314 * (1 / 298 - 1 / 350), 1e-9);
  assert.ok(E.Kc(400) > 1 && E.Kc(250) < 1e-4);
});
test('cinética coherente: kf/kr = Kc a cualquier temperatura, con y sin catalizador', () => {
  for (const T of [250, 298, 400]) for (const c of [false, true]) cerca(E.kf(T, c) / E.kr(c) / E.Kc(T), 1, 1e-12);
});
test('la composición inicial está en equilibrio', () => { const s = E.crear(); cerca(E.Q(s), E.Kc(298), 1e-12); assert.equal(E.sentido(s), ''); const v = E.velocidades(s); cerca(v.vf, v.vr, 1e-12); });
test('Q → Kc desde ambos lados y la masa se conserva', () => {
  for (const x of [0, .08]) {
    const s = E.crear(); s.NO2 = x; s.N2O4 = s.total - x / 2; assert.equal(E.sentido(s), x ? 'inversa' : 'directa');
    for (let i = 0; i < 2700; i++) { E.avanzar(s, 1 / 30); cerca(masa(s), E.INICIAL, 1e-12); }
    cerca(E.Q(s) / E.Kc(298), 1, 1e-6);
  }
});
test('al subir la temperatura hay más NO₂ (reacción endotérmica)', () => {
  const s = E.crear(), antes = s.NO2, c0 = E.color(s); s.T = 350; assert.equal(E.sentido(s), 'directa'); correr(s, 30);
  assert.ok(s.NO2 > antes * 2 && E.color(s) > c0 + .2); s.T = 270; assert.equal(E.sentido(s), 'inversa'); correr(s, 90); assert.ok(s.NO2 < antes);
});
test('al comprimir: primero se oscurece, luego aclara en parte y queda más N₂O₄', () => {
  const s = E.crear(), c0 = E.color(s), n4 = s.N2O4; s.V = .5; const c1 = E.color(s); assert.equal(E.sentido(s), 'inversa'); correr(s, 30); const c2 = E.color(s);
  assert.ok(c1 > c2 + .08 && c2 > c0 + .05, `${c0} ${c1} ${c2}`); assert.ok(s.N2O4 > n4); cerca(masa(s), E.INICIAL, 1e-12);
});
test('el catalizador no cambia Kc ni el equilibrio, solo la rapidez', () => {
  const a = E.crear(), b = E.crear(); b.cat = true; a.T = b.T = 330; correr(a, 1); correr(b, 1); assert.ok(b.NO2 > a.NO2);
  correr(a, 40); correr(b, 40); cerca(a.NO2, b.NO2, 1e-9); cerca(E.Q(b), E.Kc(330), 1e-9);
  const va = E.velocidades(a), vb = E.velocidades(b); cerca(vb.vf / va.vf, E.FACTOR_CAT, 1e-6); cerca(vb.vr / va.vr, E.FACTOR_CAT, 1e-6);
});
test('agregar N₂O₄ desplaza hacia NO₂ y tiene un tope', () => {
  const s = E.crear(), n = s.NO2; assert.ok(E.agregar(s)); assert.equal(E.sentido(s), 'directa'); correr(s, 30); assert.ok(s.NO2 > n); cerca(masa(s), E.INICIAL + E.DOSIS, 1e-12);
  let k = 0; while (E.agregar(s)) k++; assert.equal(k, 5); cerca(s.total, E.MAXIMO, 1e-12);
});
test('recién llena de N₂O₄ puro es incolora y alcanza el equilibrio en segundos', () => {
  const s = E.crear({ recien: true }); assert.equal(E.color(s), 0); assert.equal(E.sentido(s), 'directa');
  let t = 0; while (!E.enEquilibrio(s) && t < 60) { E.avanzar(s, 1 / 30); t += 1 / 30; }
  assert.ok(t > 4 && t < 20, String(t)); cerca(masa(s), E.INICIAL, 1e-12);
});
