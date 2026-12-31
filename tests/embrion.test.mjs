import test from 'node:test'; import assert from 'node:assert/strict';
import * as E from '../js/modelos/embrion.js';

test('la tabla de largo y masa por semana', () => {
  for (const [w, l, m] of [[8, 1.6, 1], [12, 5.4, 14], [20, 25.6, 300], [28, 37.6, 1000], [40, 51, 3400]]) { const x = E.medidas(w); assert.ok(Math.abs(x.largo - l) < 1e-9 && Math.abs(x.masa - m) < 1e-9, `${w}`); }
  for (let w = 0; w < 40; w += .1) { assert.ok(E.medidas(w + .1).largo >= E.medidas(w).largo - 1e-12); assert.ok(E.medidas(w + .1).masa >= E.medidas(w).masa - 1e-12); }
});
test('sin fecundación no hay desarrollo', () => {
  const s = E.crearEmbarazo(); assert.equal(E.ponerSemana(s, 20), false); assert.equal(s.semana, 2); assert.equal(E.estadoEmbarazo(s).etapa, 'óvulo'); assert.equal(E.estadoEmbarazo(s).latidos, false);
  assert.ok(E.fecundar(s)); assert.equal(E.fecundar(s), false); assert.equal(s.semana, 2); assert.equal(E.estadoEmbarazo(s).etapa, 'cigoto');
});
test('las células se duplican: 1, 2, 4, 8, 16, 32, 64, 128, y todas se pueden ver con pasos de 0.1 semanas', () => {
  const s = E.crearEmbarazo(); E.fecundar(s); const vistas = new Set(); let antes = 0;
  for (let i = 20; i <= 40; i++) { E.ponerSemana(s, i / 10); const n = E.estadoEmbarazo(s).celulas; assert.ok(n >= antes && n <= 128); antes = n; vistas.add(n); }
  assert.deepEqual([...vistas], [1, 2, 4, 8, 16, 32, 64, 128]);
});
test('etapas en orden y latidos desde la semana 6', () => {
  const s = E.crearEmbarazo(); E.fecundar(s); const vistas = [];
  for (let i = 20; i <= 400; i++) { E.ponerSemana(s, i / 10); const e = E.estadoEmbarazo(s); if (vistas.at(-1) !== e.etapa) vistas.push(e.etapa); assert.equal(e.latidos, i >= 60); }
  assert.deepEqual(vistas, ['cigoto', 'mórula', 'blastocisto', 'embrión', 'feto', 'término']);
});
