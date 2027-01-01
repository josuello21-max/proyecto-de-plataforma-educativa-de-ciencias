import test from 'node:test'; import assert from 'node:assert/strict';
import * as E from '../js/modelos/estrellas.js';
const cerca = (a, b, t) => assert.ok(Math.abs(a - b) <= t, `${a} ≉ ${b} (±${t})`);

test('el Sol: 5772 K, 1 L☉, 1 R☉ y 10 mil millones de años', () => {
  const p = E.propiedades(1, .45); assert.equal(p.etapa, 'secuencia principal'); cerca(p.T, 5772, .01); cerca(p.L, 1, 1e-9); cerca(p.R, 1, 1e-9); cerca(p.vida, 1e10, 1); assert.equal(p.color, 'amarillo');
});
test('L ∝ M^3.5 y vida ≈ 10¹⁰·M/L', () => {
  for (const m of [.1, .5, 2, 10, 40]) { const p = E.propiedades(m, .5); cerca(p.L / m ** 3.5, 1, 1e-9); cerca(p.vida / (1e10 * m / p.L), 1, 1e-9); }
  assert.ok(E.vida(10) < E.vida(1) && E.vida(.5) > E.vida(1));
});
test('más masa: más caliente y más azul', () => {
  let T = 0; for (const m of [.1, .5, 1, 2, 10, 40]) { const p = E.propiedades(m, .5); assert.ok(p.T > T); T = p.T; }
  assert.equal(E.propiedades(.3, .5).color, 'rojo'); assert.equal(E.propiedades(40, .5).color, 'azul');
});
test('Stefan–Boltzmann se cumple en todas las etapas que brillan', () => {
  for (const m of [.5, 1, 8, 30]) for (const t of [.3, .85, .95, .99]) { const p = E.propiedades(m, t); if (p.T > 0) cerca(p.L / (p.R ** 2 * (p.T / E.T_SOL) ** 4), 1, 1e-6); }
});
test('las etapas avanzan en orden y el remanente depende de la masa', () => {
  assert.deepEqual([0, .09, .1, .79, .8, .96, .97, 1].map(t => E.etapa(1, t)), ['nebulosa', 'nebulosa', 'secuencia principal', 'secuencia principal', 'gigante', 'gigante', 'enana blanca', 'enana blanca']);
  assert.deepEqual([7.9, 8, 19.9, 20, 40].map(E.remanente), ['enana blanca', 'estrella de neutrones', 'estrella de neutrones', 'agujero negro', 'agujero negro']);
  assert.ok(!E.explota(1) && E.explota(9)); assert.equal(E.etapa(.1, .9), 'secuencia principal');
});
test('gigantes enormes y frías; remanentes diminutos', () => {
  const g = E.propiedades(1, .93); assert.ok(g.R > 100 && g.R < 250 && g.T < 3700 && g.L > 1000);
  assert.ok(E.propiedades(15, .93).R > 300); assert.ok(E.propiedades(1, .99).R < .02); assert.ok(E.propiedades(12, .99).R < 1e-4);
  assert.equal(E.propiedades(25, .99).color, 'negro'); assert.equal(E.propiedades(25, .99).L, 0);
});
test('la masa remanente nunca supera la inicial en estrellas que terminan su vida', () => { for (const m of [1, 5, 8, 15, 20, 40]) assert.ok(E.masaRemanente(m) < m); });
