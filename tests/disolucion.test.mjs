import test from 'node:test'; import assert from 'node:assert/strict';
import { solubilidad, vaso, agregar, paso, medidas, brillo, TOPE } from '../js/modelos/disolucion.js';
const cerca = (a, b, t, m) => assert.ok(Math.abs(a - b) <= t, `${m ?? ''} ${a} ≉ ${b} (±${t})`);
const correr = (e, s, o) => { for (let i = 0; i < s * 20; i++) paso(e, .05, o); return e; };
const tiempo = (soluto, g, o) => { const e = vaso(soluto); agregar(e, g); let t = 0; while (e.disuelto < g - .01 && t < 600) { paso(e, .05, o); t += .05; } return t; };

test('solubilidad: datos conocidos e interpolación', () => {
  cerca(solubilidad('sal', 0), 35.7, 1e-9); cerca(solubilidad('sal', 20), 36, 1e-9); cerca(solubilidad('sal', 100), 39.8, 1e-9);
  cerca(solubilidad('azucar', 0), 179, 1e-9); cerca(solubilidad('azucar', 50), 260, 1e-9); cerca(solubilidad('azucar', 100), 487, 1e-9);
  cerca(solubilidad('azucar', 35), 232, 1e-9); assert.equal(solubilidad('aceite', 60), 0);
});
test('10 g de sal se disuelven por completo y 50 g dejan exceso: saturada', () => {
  const e = vaso(); agregar(e, 10); correr(e, 60, { T: 20 }); cerca(e.disuelto, 10, 1e-6); assert.equal(medidas(e, 20).saturada, false);
  agregar(e, 40); correr(e, 60, { T: 20, agitar: true }); const m = medidas(e, 20); cerca(m.disuelto, 36, .01); cerca(m.sinDisolver, 14, .01); assert.ok(m.saturada); cerca(m.molaridad, 6.16, .02);
});
test('agitar y calentar aceleran la disolución', () => {
  const lento = tiempo('sal', 20, { T: 20 }), agitado = tiempo('sal', 20, { T: 20, agitar: true }), caliente = tiempo('sal', 20, { T: 80 });
  assert.ok(agitado < lento / 2.5, `${agitado} ${lento}`); assert.ok(caliente < lento / 2, `${caliente} ${lento}`); assert.ok(lento < 40);
});
test('el azúcar recristaliza al enfriar', () => {
  const e = vaso('azucar'); agregar(e, 300); correr(e, 120, { T: 90, agitar: true }); cerca(e.disuelto, 300, .1);
  correr(e, 60, { T: 20 }); cerca(e.disuelto, 204, .5); assert.ok(medidas(e, 20).saturada);
});
test('solo los iones conducen', () => {
  for (const [s, c] of [['sal', true], ['azucar', false], ['aceite', false]]) { const e = vaso(s); agregar(e, 20); correr(e, 60, { agitar: true }); assert.equal(medidas(e, 20).conduce, c, s); assert.equal(brillo(e, 20) > 0, c, s); }
  assert.equal(medidas(vaso(), 20).conduce, false);
});
test('el aceite no se disuelve y hay un tope de gramos', () => {
  const e = vaso('aceite'); for (let i = 0; i < 20; i++) agregar(e); assert.equal(e.gramos, TOPE.aceite); correr(e, 30, { T: 100, agitar: true }); assert.equal(e.disuelto, 0); assert.equal(medidas(e, 100).molaridad, 0);
});
