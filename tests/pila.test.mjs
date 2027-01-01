import test from 'node:test'; import assert from 'node:assert/strict';
import { nueva, e0, nernst, medidas, avanzar, fijarTiempo, circula, F, METALES } from '../js/modelos/pila.js';
const cerca = (a, b, t, m) => assert.ok(Math.abs(a - b) <= t, `${m ?? ''} ${a} ≉ ${b} (±${t})`);
const con = o => Object.assign(nueva(), o);

test('potenciales estándar: E° = cátodo − ánodo', () => {
  cerca(e0('Zn', 'Cu'), 1.10, 1e-9); cerca(e0('Mg', 'Ag'), 3.17, 1e-9); cerca(e0('Fe', 'Cu'), .78, 1e-9); cerca(e0('Cu', 'Zn'), -1.10, 1e-9);
});
test('Nernst a 25 °C: diluir el ion del ánodo sube el potencial 29.6 mV por década', () => {
  cerca(nernst('Zn', 'Cu', 1), 1.10, 1e-9); cerca(nernst('Zn', 'Cu', .1) - 1.10, .02958, 1e-4); cerca(nernst('Zn', 'Cu', .01) - 1.10, .05916, 1e-4);
  cerca(nernst('Cu', 'Cu', .01), .05916, 1e-4); // pila de concentración
});
test('sin puente o sin cerrar no hay corriente', () => {
  for (const o of [{ cerrar: false }, { cerrar: true, puente: false }]) { const p = con(o); assert.equal(medidas(p).corriente, 0); assert.equal(medidas(p).enciende, false); avanzar(p, 10); assert.equal(p.tiempo, 0); assert.equal(medidas(p).masaAnodo, 0); assert.equal(fijarTiempo(p, 30), false); }
  assert.ok(medidas(con({ cerrar: true })).corriente > 0); assert.ok(medidas(con({ cerrar: true })).enciende);
});
test('si E < 0 no es espontánea', () => { const p = con({ anodo: 'Cu', catodo: 'Zn', cerrar: true }); assert.ok(medidas(p).E < 0); assert.equal(circula(p), false); assert.equal(medidas(p).corriente, 0); });
test('Faraday: masas proporcionales a la carga', () => {
  const p = con({ cerrar: true }); fijarTiempo(p, 30); const m = medidas(p), Q = m.corriente / 1000 * 1800;
  cerca(m.masaAnodo, Q / (2 * F) * 65.38, 1e-9); cerca(m.masaCatodo, Q / (2 * F) * 63.546, 1e-9); cerca(m.masaAnodo / m.masaCatodo, 65.38 / 63.546, 1e-9);
  const q = con({ cerrar: true }); for (let i = 0; i < 300; i++) avanzar(q, .1); cerca(medidas(q).masaAnodo, m.masaAnodo, 1e-9);
  const ag = con({ catodo: 'Ag', cerrar: true }); fijarTiempo(ag, 30); const a = medidas(ag); cerca(a.masaCatodo / METALES.Ag.M, 2 * a.masaAnodo / METALES.Zn.M, 1e-9);
  avanzar(ag, 100); assert.equal(ag.tiempo, 60);
});
test('el LED necesita al menos 0.8 V por celda', () => {
  assert.equal(medidas(con({ anodo: 'Fe', cerrar: true })).enciende, false); assert.equal(medidas(con({ anodo: 'Mg', cerrar: true })).enciende, true);
  assert.equal(medidas(con({ modo: 'limon', cerrar: true })).enciende, true); assert.equal(medidas(con({ modo: 'limon', anodo: 'Fe', cerrar: true })).enciende, false);
  const l = con({ modo: 'limon', cerrar: true, puente: false }); assert.ok(medidas(l).corriente > 0 && medidas(l).corriente < 2); fijarTiempo(l, 60); assert.equal(medidas(l).masaCatodo, 0);
});
test('óxido: la sal acelera y la pintura protege', () => {
  const ox = o => { const p = con({ modo: 'oxido', ...o }); fijarTiempo(p, 30); return medidas(p).oxido; };
  assert.ok(ox({ sal: true }) > ox({}) * 2); assert.ok(ox({ pintura: true }) < .05); assert.ok(ox({ pintura: true, sal: true }) < .1);
  assert.equal(medidas(con({ modo: 'oxido' })).oxido, 0); const p = con({ modo: 'oxido' }); let a = 0; for (let i = 0; i < 60; i++) { avanzar(p, 1); const x = medidas(p).oxido; assert.ok(x > a && x < 1); a = x; } cerca(a, .6, 1e-9);
});
