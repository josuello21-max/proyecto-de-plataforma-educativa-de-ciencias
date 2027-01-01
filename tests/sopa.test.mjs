import test from 'node:test'; import assert from 'node:assert/strict';
import * as S from '../js/modelos/sopa.js';
const base = { chispa: true, calor: .6, dias: 7 };

test('sin chispa, sin ebullición o sin tiempo no se forma nada', () => {
  for (const s of [{ ...base, chispa: false }, { ...base, calor: 0 }, { ...base, calor: .15 }, { ...base, dias: 0 }]) {
    assert.equal(S.concentracion(s), 0); assert.equal(S.aminoacidos(s), 0); assert.equal(S.color(s), 0); assert.equal(S.vistos1953(s), 0);
  }
});
test('la acumulación crece con los días y el tope es de 14 tipos', () => {
  let c = 0, n = 0;
  for (let d = 0; d <= 14; d += .5) { const s = { ...base, dias: d }; assert.ok(S.concentracion(s) >= c && S.aminoacidos(s) >= n); c = S.concentracion(s); n = S.aminoacidos(s); assert.ok(c <= 1 && n <= 14); }
  assert.equal(n, 14); assert.equal(S.aminoacidos({ ...base, calor: 1, dias: 14 }), S.TOPE_AA);
});
test('a la semana el papel de 1953 muestra 5 y los métodos modernos muchos más', () => {
  assert.equal(S.vistos1953(base), 5); assert.ok(S.aminoacidos(base) >= 10 && S.aminoacidos(base) <= 13);
  assert.equal(S.NOMBRES.length, 5); assert.ok(S.color({ ...base, dias: 1 }) > .25);
});
test('poros: sin gradiente no hay acumulación y hay un calor intermedio óptimo', () => {
  assert.equal(S.concentracionPoros({ calor: 0, dias: 9 }), 0); assert.equal(S.concentracionPoros({ calor: .6, dias: 0 }), 0);
  const c = k => S.concentracionPoros({ calor: k, dias: 14 });
  assert.ok(c(.6) > .95 && c(.6) > c(.2) && c(.6) > c(1));
});
test('por debajo del umbral no hay vesículas; por encima sí, sin crecer', () => {
  const P = S.protocelulas();
  S.ajustar(P, { grasas: .25, calor: .5 }); assert.equal(P.ves.length, 0);
  S.ajustar(P, { grasas: .4, calor: .5 }); assert.equal(P.ves.length, 3);
  for (let i = 0; i < 2000; i++) S.paso(P, .05, { grasas: .4, calor: .5 });
  assert.equal(P.divisiones, 0); assert.ok(P.ves.every(v => v.a === 1));
});
test('con exceso de grasas y corrientes suaves crecen y se dividen', () => {
  const P = S.protocelulas(), c = { grasas: .8, calor: .5 };
  S.ajustar(P, c); const n0 = P.ves.length; let t = 0;
  while (!P.divisiones && t < 30) { S.paso(P, .05, c); t += .05; }
  assert.ok(t > 3 && t < 10, `primera división a los ${t} s`); assert.ok(P.ves.length > n0);
  assert.equal(P.ves.length, n0 + P.divisiones);
  for (let i = 0; i < 3000; i++) S.paso(P, .05, c);
  assert.equal(P.ves.length, S.MAXV); assert.ok(P.ves.every(v => v.a >= 1 && v.a <= 2));
});
test('sin corrientes se alargan pero no se parten; al agitar sí', () => {
  const P = S.protocelulas(), quieto = { grasas: .8, calor: .1 };
  for (let i = 0; i < 1000; i++) S.paso(P, .05, quieto);
  assert.equal(P.divisiones, 0); assert.ok(P.ves.every(v => v.a === 3));
  for (let i = 0; i < 5; i++) S.paso(P, .05, { grasas: .8, calor: .5 });
  assert.ok(P.divisiones > 0);
});
test('demasiado calor deshace las membranas y al enfriar se vuelven a armar', () => {
  const P = S.protocelulas(); S.ajustar(P, { grasas: .8, calor: .95 }); assert.equal(P.ves.length, 0);
  assert.ok(!S.creciendo(.8, .95)); S.ajustar(P, { grasas: .8, calor: .5 }); assert.ok(P.ves.length >= 2);
});
