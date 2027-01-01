import test from 'node:test'; import assert from 'node:assert/strict';
import { MEZCLAS, METODOS, COLORANTES, recorrido, resultado, nuevo, separar, paso, medidas, reiniciar, T_ETANOL, T_AGUA, T_AMB } from '../js/modelos/mezclas.js';
const cerca = (a, b, t, m) => assert.ok(Math.abs(a - b) <= t, `${m ?? ''} ${a} ≉ ${b} (±${t})`);
const correr = (e, s) => { for (let i = 0; i < s * 20; i++) paso(e, .05); return e; };

test('qué método sirve para cada mezcla', () => {
  const buenos = { 'arena-hierro': ['imán'], 'arena-agua': ['filtro', 'destilación'], 'agua-sal': ['evaporación', 'destilación'], tinta: ['cromatografía'], 'agua-alcohol': ['destilación'] };
  for (const z of Object.keys(MEZCLAS)) for (const m of Object.keys(METODOS)) { const r = resultado(z, m); assert.equal(r.correcto, buenos[z].includes(m), z + ' ' + m); assert.ok(r.porque.length > 20); }
});
test('cada par llega a su resultado', () => {
  for (const z of Object.keys(MEZCLAS)) for (const m of Object.keys(METODOS)) {
    const e = nuevo(z, m); correr(e, 2); assert.equal(e.p, 0, 'sin «separar» no pasa nada'); separar(e); e.calor = .6; correr(e, 60);
    const x = medidas(e), r = resultado(z, m); cerca(x.separado, r.rinde, 1e-9, z + ' ' + m); assert.deepEqual(x.componentes, r.comps); if (!r.rinde) assert.equal(x.pureza, 0);
  }
});
test('sin calor no se evapora y se enfría', () => {
  const e = separar(nuevo('agua-sal', 'evaporación')); e.calor = 0; correr(e, 20); assert.equal(e.p, 0); assert.equal(e.T, T_AMB);
  e.calor = 1; correr(e, 6); assert.equal(e.T, T_AGUA); e.calor = 0; correr(e, 10); assert.ok(e.T < T_AGUA);
});
test('curva de calentamiento con mesetas a 78.4 y 100 °C', () => {
  const e = separar(nuevo('agua-alcohol', 'destilación')); e.calor = .5; correr(e, 12); assert.equal(e.T, T_ETANOL); assert.ok(e.p > 0 && e.p < 1);
  correr(e, 12); assert.equal(e.p, 1); correr(e, 10); assert.equal(e.T, T_AGUA); assert.ok(e.agua > 0); assert.deepEqual(medidas(e).componentes, ['alcohol', 'agua']);
  assert.ok(e.curva.filter(c => c[1] === T_ETANOL).length > 20); assert.ok(e.curva.filter(c => c[1] === T_AGUA).length > 10);
});
test('calentar muy fuerte empeora la pureza del alcohol', () => {
  const p = q => { const e = separar(nuevo('agua-alcohol', 'destilación')); e.calor = q; correr(e, 90); return medidas(e).pureza; };
  cerca(p(.4), .92, 1e-9); cerca(p(1), .62, 1e-9);
});
test('Rf de tres colorantes: distancia proporcional al frente del disolvente', () => {
  assert.equal(COLORANTES.length, 3); for (let i = 0; i < 3; i++) { assert.ok(COLORANTES[i].rf > 0 && COLORANTES[i].rf < 1); cerca(recorrido(i, 10) / 10, COLORANTES[i].rf, 1e-12); } assert.ok(recorrido(0, 5) > recorrido(1, 5) && recorrido(1, 5) > recorrido(2, 5));
});
test('reiniciar y volver a separar', () => {
  const e = separar(nuevo()); correr(e, 10); assert.equal(e.p, 1); separar(e); assert.equal(e.p, 0); assert.ok(e.activo); reiniciar(e); assert.equal(e.activo, false); assert.equal(medidas(e).separado, 0);
});
