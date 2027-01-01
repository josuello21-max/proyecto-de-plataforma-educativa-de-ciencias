import { test } from 'node:test'; import assert from 'node:assert/strict';
import { R, T_AMB, volumen, vrms, densidadAire, flota, sustentacion, alturaEquilibrio, subir, inicial, cambiar } from '../js/modelos/globo.js';

const cerca = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);
test('volumen molar a 273.15 K y 1 atm: 22.4 L', () => cerca(volumen(1, 273.15, 1), 22.414, .01));
test('rapidez cuadrática media del aire a 300 K ≈ 508 m/s y crece con √T', () => { cerca(vrms(300), 508.3, .5); cerca(vrms(400) / vrms(300), Math.sqrt(4 / 3)); });
test('el aire caliente es menos denso; el globo necesita además cargar la canasta', () => {
  assert.ok(densidadAire(373, 1) < densidadAire(T_AMB, 1)); cerca(densidadAire(298, 1), 1.185, .002);
  assert.ok(sustentacion(320, 1) > 0); assert.equal(flota(320, 1), false); assert.equal(flota(351, 1), false); assert.equal(flota(355, 1), true);
  assert.equal(flota(373, .2), false); assert.equal(flota(320, 3), true);
});
test('sube hasta la altura de equilibrio y baja al enfriar', () => {
  let h = 0; for (let i = 0; i < 2000; i++) h = subir(h, 400, 1, .05); cerca(h, alturaEquilibrio(400, 1), 1); assert.ok(h > 3000);
  for (let i = 0; i < 3000; i++) h = subir(h, 300, 1, .05); assert.equal(h, 0);
});
test('Charles: a P fija, V es proporcional a T', () => { const a = inicial(), { gas } = cambiar(a, 'T', 450, 'P'); cerca(gas.V / a.V, 1.5); assert.equal(gas.P, 1); });
test('Boyle: a T fija, P·V no cambia', () => { const a = inicial(), { gas } = cambiar(a, 'P', 2, 'T'); cerca(gas.V, a.V / 2); cerca(gas.P * gas.V, a.P * a.V); });
test('Gay-Lussac: a V fijo, P es proporcional a T, y P cambia T', () => {
  const a = inicial(), g = cambiar(a, 'T', 400, 'V').gas; cerca(g.V, a.V); cerca(g.P, 4 / 3);
  const h = cambiar(a, 'P', 1.2, 'V').gas; cerca(h.T, 360); cerca(h.V, a.V);
});
test('la variable fija no cambia y los límites respetan PV = nRT', () => {
  const a = inicial(); for (const f of ['T', 'P']) assert.equal(cambiar(a, f, 2, f).motivo, 'fijo');
  for (const [id, v] of [['n', 3], ['T', 450], ['P', .2], ['P', 3]]) { let g = cambiar(a, 'n', 3, 'V').gas; g = cambiar(g, id, v, 'V').gas; cerca(g.P * g.V, g.n * R * g.T, 1e-6); assert.ok(g.P >= .2 - 1e-9 && g.P <= 3 + 1e-9 && g.T >= 250 - 1e-9 && g.T <= 450 + 1e-9 && g.n >= .5 - 1e-9); }
  const m = cambiar(cambiar(a, 'n', 3, 'nada').gas, 'P', 3, 'nada').gas, n = cambiar(m, 'T', 450, 'V'); assert.equal(n.motivo, 'limite'); cerca(n.gas.P, 3);
});
