import test from 'node:test'; import assert from 'node:assert/strict';
import { N, dado, supervivencia, poblacionInicial, media, varianza, depredar, generacion } from '../js/modelos/seleccion.js';

const promedio = (opc, gens, semillas = 40) => { let m = 0, v = 0; for (let s = 1; s <= semillas; s++) { const R = dado(s); let p = poblacionInicial(R); for (let g = 0; g < gens; g++) p = generacion(p, opc, R); m += media(p); v += varianza(p); } return { m: m / semillas, v: v / semillas }; };

test('el camuflado sobrevive más que el que contrasta', () => {
  assert.equal(supervivencia(.3, .3, 1), 1);
  assert.ok(supervivencia(.35, .3, .8) > supervivencia(.8, .3, .8));
  assert.equal(supervivencia(1, 0, 0), 1);
});
test('con presión 0.8 la media se acerca al fondo en menos de 15 generaciones', () => {
  for (const fondo of [.1, .9]) { const { m } = promedio({ fondo, presion: .8, mutacion: .04 }, 14); assert.ok(Math.abs(m - fondo) < .1, `fondo ${fondo} media ${m}`); }
});
test('con presión 0 no hay tendencia', () => {
  const ini = promedio({ fondo: .05, presion: 0, mutacion: .04 }, 0).m, a = promedio({ fondo: .05, presion: 0, mutacion: .04 }, 15).m, b = promedio({ fondo: .95, presion: 0, mutacion: .04 }, 15).m;
  assert.ok(Math.abs(a - ini) < .07, `${ini} → ${a}`); assert.ok(Math.abs(a - b) < .02);
});
test('sin variación (población uniforme y mutación 0) no hay cambio', () => {
  const R = dado(3); let p = Array(N).fill(.7); for (let g = 0; g < 20; g++) p = generacion(p, { fondo: .1, presion: .9, mutacion: 0 }, R);
  assert.equal(p.length, N); assert.ok(p.every(c => c === .7));
});
test('nadie cambia de color en vida: los sobrevivientes conservan el suyo y siempre queda alguno', () => {
  const R = dado(5), p = poblacionInicial(R), copia = p.slice(); const v = depredar(p, { fondo: 0, presion: 1 }, R);
  assert.deepEqual(p, copia); assert.ok(v.length >= 1); assert.ok(p.every(c => c >= 0 && c <= 1));
});
