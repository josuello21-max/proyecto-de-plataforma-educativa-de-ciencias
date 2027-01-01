import test from 'node:test'; import assert from 'node:assert/strict';
import { FASES, HITOS, inicial, ajustar, paso, estado, faseDe, enganche } from '../js/modelos/mitosis.js';

const con = (...p) => { const m = inicial(); for (const [k, v] of p) ajustar(m, k, v); return m; };
const correr = m => { ajustar(m, 'dividir'); const ev = []; for (let i = 0; i < 2000 && m.corriendo; i++) { const e = paso(m, .05); if (e) ev.push(e); } return ev; };

test('estado trae las claves pedidas', () => { const s = estado(inicial()); for (const k of ['tipo', 'avance', 'fase', 'cromosomas', 'cromatidas', 'celulas', 'divisiones', 'control', 'errores', 'iguales']) assert.ok(k in s, k); });
test('las fases van en orden', () => {
  assert.deepEqual(FASES.mitosis.map(f => f[1]), ['interfase', 'profase', 'metafase', 'anafase', 'telofase', 'citocinesis']);
  for (const [t, F] of Object.entries(FASES)) F.forEach((f, i) => { assert.equal(faseDe(t, f[0]).nombre, f[1]); if (i) assert.ok(f[0] > F[i - 1][0]); });
});
test('mitosis: 2n=4 se copia y se reparte en dos células iguales', () => {
  const a = estado(con()); assert.deepEqual([a.cromosomas, a.cromatidas, a.celulas], [4, 4, 1]);
  const b = estado(con(['fase', .45])); assert.deepEqual([b.fase, b.cromosomas, b.cromatidas], ['metafase', 4, 8]);
  assert.equal(estado(con(['fase', .6])).cromosomas, 8);
  const c = estado(con(['fase', 1])); assert.deepEqual([c.celulas, c.cromosomas, c.cromatidas, c.divisiones, c.iguales, c.errores], [2, 4, 4, 1, true, 0]);
});
test('meiosis: cuatro células con la mitad y no iguales', () => {
  const s = estado(con(['tipo', 'meiosis'], ['fase', 1])); assert.deepEqual([s.celulas, s.cromosomas, s.cromatidas, s.divisiones, s.iguales], [4, 2, 2, 2, false]); assert.deepEqual(s.reparto, [2, 2, 2, 2]);
  const m = estado(con(['tipo', 'meiosis'], ['fase', .55])); assert.deepEqual([m.fase, m.celulas, m.cromosomas, m.cromatidas], ['profase II', 2, 2, 4]);
});
test('dividir recorre todo y el punto de control detiene hasta enganchar', () => {
  const m = con(); const ev = correr(m); assert.deepEqual(ev, ['esperando', 'reparado']); const s = estado(m); assert.deepEqual([s.celulas, s.iguales, s.errores, s.divisiones], [2, true, 0, 1]);
  correr(m); assert.equal(estado(m).divisiones, 2);
});
test('sin punto de control hay error y las hijas no son iguales', () => {
  const m = con(['control', false]); assert.deepEqual(correr(m), []); const s = estado(m); assert.equal(s.errores, 1); assert.equal(s.iguales, false); assert.deepEqual(s.reparto, [5, 3]); assert.equal(enganche(m), 0);
  const g = con(['tipo', 'meiosis'], ['control', false]); correr(g); assert.deepEqual(estado(g).reparto, [3, 3, 1, 1]);
});
test('el resultado se borra al cambiar los controles y reiniciar limpia contadores', () => {
  const m = con(); correr(m); ajustar(m, 'control', false); assert.equal(estado(m).iguales, false); assert.equal(estado(m).celulas, 1); correr(m);
  ajustar(m, 'reiniciar'); const s = estado(m); assert.deepEqual([s.divisiones, s.errores, s.control, s.avance], [0, 0, true, 0]);
  ajustar(m, 'fase', 1); ajustar(m, 'fase', .9); ajustar(m, 'fase', 1); assert.equal(estado(m).divisiones, 1);
});
